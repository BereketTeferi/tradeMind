import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getStorage } from '@/lib/storage';

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ tradeId: string; screenshotId: string }> },
) {
  try {
    const { tradeId, screenshotId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Ownership: trade must belong to user
    const trade = await prisma.trade.findFirst({
      where: { id: tradeId, userId: session.user.id },
      select: { id: true },
    });
    if (!trade) {
      return NextResponse.json({ error: 'Trade not found' }, { status: 404 });
    }

    const screenshot = await prisma.screenshot.findFirst({
      where: { id: screenshotId, tradeId },
      select: { id: true, storageKey: true },
    });
    if (!screenshot) {
      return NextResponse.json({ error: 'Screenshot not found' }, { status: 404 });
    }

    // Delete from storage (idempotent) and DB
    await getStorage().delete(screenshot.storageKey);
    await prisma.screenshot.delete({ where: { id: screenshotId } });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
