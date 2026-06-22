import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getStorage } from '@/lib/storage';

// === Trade ownership check (used by every screenshot route) =================

async function requireOwnedTrade(tradeId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error('Unauthorized');
  const trade = await prisma.trade.findFirst({
    where: { id: tradeId, userId: session.user.id },
    select: { id: true, userId: true },
  });
  if (!trade) throw new Error('Trade not found');
  return { userId: session.user.id, trade };
}

// === GET — list screenshots for a trade =====================================

export async function GET(
  req: Request,
  { params }: { params: Promise<{ tradeId: string }> },
) {
  try {
    const { tradeId } = await params;
    await requireOwnedTrade(tradeId);
    const url = new URL(req.url);
    const kind = url.searchParams.get('kind');

    const screenshots = await prisma.screenshot.findMany({
      where: {
        tradeId,
        ...(kind && { kind: kind as 'ENTRY' | 'EXIT' | 'OTHER' }),
      },
      orderBy: { createdAt: 'asc' },
    });

    const storage = getStorage();
    return NextResponse.json({
      screenshots: screenshots.map((s) => ({
        ...s,
        url: storage.getUrl(s.storageKey),
      })),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    const status = msg === 'Unauthorized' ? 401 : msg === 'Trade not found' ? 404 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

// === POST — upload one or more screenshots ===================================

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB hard cap

export async function POST(
  req: Request,
  { params }: { params: Promise<{ tradeId: string }> },
) {
  try {
    const { tradeId } = await params;
    const { userId } = await requireOwnedTrade(tradeId);

    const formData = await req.formData();
    const files = formData.getAll('files');
    const kindRaw = (formData.get('kind') as string | null) ?? 'OTHER';
    const kind = (['ENTRY', 'EXIT', 'OTHER'] as const).includes(kindRaw as 'ENTRY' | 'EXIT' | 'OTHER')
      ? (kindRaw as 'ENTRY' | 'EXIT' | 'OTHER')
      : 'OTHER';

    if (!files.length) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }

    const storage = getStorage();
    const created: Array<{ id: string; url: string }> = [];

    for (const file of files) {
      if (!(file instanceof File)) continue;
      if (!ALLOWED_MIME.includes(file.type)) {
        return NextResponse.json(
          { error: `Unsupported type: ${file.type}. Allowed: ${ALLOWED_MIME.join(', ')}` },
          { status: 400 },
        );
      }
      const buf = Buffer.from(await file.arrayBuffer());
      if (buf.length > MAX_SIZE) {
        return NextResponse.json(
          { error: `File "${file.name}" exceeds ${MAX_SIZE / 1024 / 1024}MB` },
          { status: 400 },
        );
      }

      // Generate an opaque key: <userId>/<tradeId>/<timestamp>-<random>.<ext>
      const ext = file.name.split('.').pop() ?? 'jpg';
      const safeExt = ext.toLowerCase().replace(/[^a-z0-9]/g, '');
      const key = `${userId}/${tradeId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

      const result = await storage.upload({
        body: buf,
        key,
        mimeType: file.type,
        originalName: file.name,
      });

      const row = await prisma.screenshot.create({
        data: {
          tradeId,
          kind,
          originalName: file.name,
          mimeType: file.type,
          size: result.size,
          originalSize: buf.length,
          storageKey: result.key,
        },
        select: { id: true },
      });

      created.push({ id: row.id, url: result.url });
    }

    return NextResponse.json({ created }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    const status = msg === 'Unauthorized' ? 401 : msg === 'Trade not found' ? 404 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
