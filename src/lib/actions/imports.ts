'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { ImportFormat, ImportStatus } from '@prisma/client';
import {
  parseCsv,
  autoMapColumns,
  convertRow,
  detectInFileDuplicates,
  type TradeColumn,
} from '@/lib/services/csv-import';
import { computeAll } from '@/lib/trade-calculations';

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Error('Unauthorized');
  return session.user.id;
}

// === Preview =================================================================

export async function previewCsv(input: {
  fileName: string;
  content: string;
}) {
  const userId = await requireUser();

  const parsed = parseCsv(input.content);
  if (parsed.headers.length === 0) {
    throw new Error('Could not detect any headers in the CSV file');
  }
  if (parsed.rows.length === 0) {
    throw new Error('CSV file contains no data rows');
  }

  const mapping = autoMapColumns(parsed.headers);

  // Create a pending batch to track this import
  const batch = await prisma.importBatch.create({
    data: {
      userId,
      format: ImportFormat.CSV,
      status: ImportStatus.PREVIEWED,
      fileName: input.fileName,
      totalRows: parsed.rows.length,
      mapping: mapping as object,
    },
  });

  // Convert first 5 rows for preview
  const sample = parsed.rows.slice(0, 5).map((r) => convertRow(r, mapping));
  const converted = parsed.rows.map((r) => convertRow(r, mapping));
  const inFileDups = detectInFileDuplicates(converted);

  return {
    batchId: batch.id,
    fileName: input.fileName,
    headers: parsed.headers,
    sample,
    totalRows: parsed.rows.length,
    validCount: converted.filter((t) => t.valid).length,
    invalidCount: converted.filter((t) => !t.valid).length,
    inFileDuplicateCount: inFileDups.size / 2, // each dup is 2 rows
    detectedMapping: mapping,
  };
}

// === Update mapping ==========================================================

const mappingSchema = z.record(z.string(), z.string());

export async function updateMapping(batchId: string, mapping: Record<string, string>) {
  const userId = await requireUser();
  const parsed = mappingSchema.parse(mapping);

  const batch = await prisma.importBatch.findFirst({
    where: { id: batchId, userId },
    select: { id: true },
  });
  if (!batch) throw new Error('Import batch not found');

  await prisma.importBatch.update({
    where: { id: batchId },
    data: { mapping: parsed },
  });

  return { ok: true };
}

// === Confirm import =========================================================

const tradeColumnSchema = z.enum([
  'symbol',
  'direction',
  'quantity',
  'entryPrice',
  'exitPrice',
  'stopLoss',
  'takeProfit',
  'openDate',
  'closeDate',
  'notes',
  'pnl',
]);

export async function confirmImport(input: {
  batchId: string;
  content: string;
  mapping: Record<string, string>;
  skipDuplicates: boolean;
}) {
  const userId = await requireUser();

  const batch = await prisma.importBatch.findFirst({
    where: { id: input.batchId, userId },
    select: { id: true, fileName: true, format: true },
  });
  if (!batch) throw new Error('Import batch not found');

  const parsed = parseCsv(input.content);

  // Validate mapping values
  for (const k of Object.keys(input.mapping)) {
    if (!tradeColumnSchema.safeParse(k).success) {
      throw new Error(`Invalid mapping column: ${k}`);
    }
  }

  const converted = parsed.rows.map((r) => convertRow(r, input.mapping as Partial<Record<TradeColumn, string>>));
  const inFileDups = detectInFileDuplicates(converted);

  // Existing trades for cross-file duplicate detection
  const existingTrades = await prisma.trade.findMany({
    where: { userId },
    select: { symbol: true, openDate: true, quantity: true },
  });
  const existingKey = new Set(
    existingTrades.map((t) => `${t.symbol}|${t.openDate.toISOString()}|${t.quantity}`),
  );

  let imported = 0;
  let skipped = 0;
  let failed = 0;
  const errors: Array<{ row: number; error: string }> = [];

  for (let i = 0; i < converted.length; i++) {
    const t = converted[i]!;
    if (!t.valid) {
      failed++;
      errors.push({ row: i + 1, error: t.errors.join('; ') });
      continue;
    }
    if (input.skipDuplicates && inFileDups.has(i)) {
      skipped++;
      continue;
    }
    const k = `${t.symbol}|${t.openDate!.toISOString()}|${t.quantity}`;
    if (input.skipDuplicates && existingKey.has(k)) {
      skipped++;
      continue;
    }

    try {
      const calc = computeAll({
        direction: t.direction,
        quantity: t.quantity,
        entryPrice: t.entryPrice,
        exitPrice: t.exitPrice,
        stopLoss: t.stopLoss,
        takeProfit: t.takeProfit,
        openDate: t.openDate,
        closeDate: t.closeDate,
      });

      await prisma.trade.create({
        data: {
          userId,
          symbol: t.symbol,
          direction: t.direction,
          quantity: t.quantity,
          entryPrice: t.entryPrice,
          exitPrice: t.exitPrice,
          stopLoss: t.stopLoss,
          takeProfit: t.takeProfit,
          openDate: t.openDate!,
          closeDate: t.closeDate,
          notes: t.notes,
          pnl: calc.pnl,
          riskReward: calc.riskReward,
          duration: calc.duration,
        },
      });
      imported++;
      existingKey.add(k); // prevent in-batch dupes
    } catch (e) {
      failed++;
      errors.push({
        row: i + 1,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  await prisma.importBatch.update({
    where: { id: input.batchId },
    data: {
      status: ImportStatus.COMPLETED,
      importedRows: imported,
      skippedRows: skipped,
      failedRows: failed,
      errors: errors.slice(0, 100) as object, // cap error list
      completedAt: new Date(),
    },
  });

  revalidatePath('/journal');
  revalidatePath('/dashboard');
  revalidatePath('/import');
  revalidateTag('analytics');

  return {
    imported,
    skipped,
    failed,
    errorCount: errors.length,
  };
}

// === List import history ====================================================

export async function listImportHistory(limit = 20) {
  const userId = await requireUser();
  return prisma.importBatch.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      format: true,
      status: true,
      fileName: true,
      totalRows: true,
      importedRows: true,
      skippedRows: true,
      failedRows: true,
      createdAt: true,
      completedAt: true,
    },
  });
}
