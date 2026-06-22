'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { computeAll, type TradeInput } from '@/lib/trade-calculations';
import { validateAllValues, type FieldType, type ValidationRules } from '@/lib/field-types';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';

// === Auth ====================================================================

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Error('Unauthorized');
  return session.user.id;
}

// === Types ===================================================================

export type SortField = 'openDate' | 'pnl' | 'symbol' | 'rr';
export type SortDir = 'asc' | 'desc';

export interface ListTradesFilters {
  search?: string;
  direction?: 'LONG' | 'SHORT' | null;
  dateFrom?: Date | null;
  dateTo?: Date | null;
  symbol?: string | null;
  sortBy?: SortField;
  sortDir?: SortDir;
  page?: number;
  pageSize?: number;
}

export interface ListTradesResult {
  trades: TradeWithValues[];
  total: number;
  page: number;
  pageSize: number;
}

export type TradeWithValues = Prisma.TradeGetPayload<{
  include: {
    values: {
      include: { field: { include: { options: true } } };
    };
    _count: {
      select: { screenshots: true };
    };
  };
}>;

// === List ====================================================================

export async function listTrades(filters: ListTradesFilters = {}): Promise<ListTradesResult> {
  const userId = await requireUser();

  const {
    search,
    direction,
    dateFrom,
    dateTo,
    symbol,
    sortBy = 'openDate',
    sortDir = 'desc',
    page = 1,
    pageSize = 50,
  } = filters;

  const where: Prisma.TradeWhereInput = {
    userId,
    ...(direction && { direction }),
    ...(symbol && { symbol }),
    ...((dateFrom || dateTo) && {
      openDate: {
        ...(dateFrom && { gte: dateFrom }),
        ...(dateTo && { lte: dateTo }),
      },
    }),
    ...(search && {
      OR: [
        { symbol: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const orderBy: Prisma.TradeOrderByWithRelationInput = (() => {
    switch (sortBy) {
      case 'pnl':
        return { pnl: sortDir };
      case 'symbol':
        return { symbol: sortDir };
      case 'rr':
        return { riskReward: sortDir };
      default:
        return { openDate: sortDir };
    }
  })();

  const [trades, total] = await Promise.all([
    prisma.trade.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        values: {
          include: {
            field: { include: { options: true } },
          },
        },
        _count: {
          select: { screenshots: true },
        },
      },
    }),
    prisma.trade.count({ where }),
  ]);

  return { trades, total, page, pageSize };
}

// === Create / Update =========================================================

const tradeSchema = z.object({
  symbol: z.string().trim().min(1).max(32),
  direction: z.enum(['LONG', 'SHORT']),
  quantity: z.number().positive().max(1_000_000),
  entryPrice: z.number().nullable(),
  exitPrice: z.number().nullable(),
  stopLoss: z.number().nullable(),
  takeProfit: z.number().nullable(),
  openDate: z.date(),
  closeDate: z.date().nullable(),
  notes: z.string().max(2000).nullable(),
  customValues: z.record(z.string(), z.unknown()).default({}),
});

export type TradeFormInput = z.infer<typeof tradeSchema>;

export async function createTrade(input: TradeFormInput) {
  const userId = await requireUser();
  const data = tradeSchema.parse(input);

  // === Validate custom field values ===
  const fields = await prisma.customField.findMany({
    where: { userId },
    include: { options: true },
    orderBy: { order: 'asc' },
  });
  const validationResult = validateAllValues(
    fields.map((f) => ({
      key: f.key,
      type: f.type as FieldType,
      required: f.required,
      validation: (f.validation as ValidationRules | null) ?? null,
      options: f.options,
    })),
    data.customValues,
  );
  if (!validationResult.valid) {
    throw new Error(
      `Invalid custom values: ${Object.entries(validationResult.errors)
        .map(([k, e]) => `${k}: ${e}`)
        .join('; ')}`,
    );
  }

  // === Compute & persist ===
  const calc = computeAll({
    direction: data.direction,
    quantity: data.quantity,
    entryPrice: data.entryPrice,
    exitPrice: data.exitPrice,
    stopLoss: data.stopLoss,
    takeProfit: data.takeProfit,
    openDate: data.openDate,
    closeDate: data.closeDate,
  });

  const trade = await prisma.trade.create({
    data: {
      userId,
      symbol: data.symbol.toUpperCase(),
      direction: data.direction,
      quantity: data.quantity,
      entryPrice: data.entryPrice,
      exitPrice: data.exitPrice,
      stopLoss: data.stopLoss,
      takeProfit: data.takeProfit,
      openDate: data.openDate,
      closeDate: data.closeDate,
      notes: data.notes,
      pnl: calc.pnl,
      riskReward: calc.riskReward,
      duration: calc.duration,
      values: {
        create: fields.map((f) => buildCustomValue(f, data.customValues[f.key])),
      },
    },
  });

  revalidatePath('/journal');
  revalidatePath('/dashboard');
  revalidateTag('analytics');
  return trade;
}

export async function updateTrade(id: string, input: TradeFormInput) {
  const userId = await requireUser();
  const data = tradeSchema.parse(input);

  // Ownership check
  const existing = await prisma.trade.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) throw new Error('Trade not found');

  const fields = await prisma.customField.findMany({
    where: { userId },
    include: { options: true },
    orderBy: { order: 'asc' },
  });

  const validationResult = validateAllValues(
    fields.map((f) => ({
      key: f.key,
      type: f.type as FieldType,
      required: f.required,
      validation: (f.validation as ValidationRules | null) ?? null,
      options: f.options,
    })),
    data.customValues,
  );
  if (!validationResult.valid) {
    throw new Error(
      `Invalid custom values: ${Object.entries(validationResult.errors)
        .map(([k, e]) => `${k}: ${e}`)
        .join('; ')}`,
    );
  }

  const calc = computeAll({
    direction: data.direction,
    quantity: data.quantity,
    entryPrice: data.entryPrice,
    exitPrice: data.exitPrice,
    stopLoss: data.stopLoss,
    takeProfit: data.takeProfit,
    openDate: data.openDate,
    closeDate: data.closeDate,
  });

  // Replace custom values atomically
  await prisma.$transaction([
    prisma.tradeCustomValue.deleteMany({ where: { tradeId: id } }),
    prisma.trade.update({
      where: { id },
      data: {
        symbol: data.symbol.toUpperCase(),
        direction: data.direction,
        quantity: data.quantity,
        entryPrice: data.entryPrice,
        exitPrice: data.exitPrice,
        stopLoss: data.stopLoss,
        takeProfit: data.takeProfit,
        openDate: data.openDate,
        closeDate: data.closeDate,
        notes: data.notes,
        pnl: calc.pnl,
        riskReward: calc.riskReward,
        duration: calc.duration,
        values: {
          create: fields.map((f) => buildCustomValue(f, data.customValues[f.key])),
        },
      },
    }),
  ]);

  revalidatePath('/journal');
  revalidatePath('/dashboard');
  revalidateTag('analytics');
  return { id };
}

export async function deleteTrade(id: string) {
  const userId = await requireUser();
  const existing = await prisma.trade.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) throw new Error('Trade not found');

  await prisma.trade.delete({ where: { id } });
  revalidatePath('/journal');
  revalidatePath('/dashboard');
  revalidateTag('analytics');
  return { id };
}

export async function getTrade(id: string): Promise<TradeWithValues | null> {
  const userId = await requireUser();
  return prisma.trade.findFirst({
    where: { id, userId },
    include: {
      values: {
        include: { field: { include: { options: true } } },
      },
      _count: {
        select: { screenshots: true },
      },
    },
  });
}

// === Helpers =================================================================

interface FieldDefForValue {
  id: string;
  key: string;
  type: FieldType;
}

function buildCustomValue(field: FieldDefForValue, raw: unknown) {
  const base = { fieldId: field.id };

  switch (field.type) {
    case 'TEXT':
      return { ...base, textValue: typeof raw === 'string' ? raw : null };
    case 'NUMBER': {
      const n = typeof raw === 'number' ? raw : raw == null ? null : Number(raw);
      return { ...base, numberValue: Number.isFinite(n as number) ? (n as number) : null };
    }
    case 'DATE': {
      if (!raw) return { ...base, dateValue: null };
      const d = raw instanceof Date ? raw : new Date(String(raw));
      return { ...base, dateValue: Number.isNaN(d.getTime()) ? null : d };
    }
    case 'BOOLEAN':
      return { ...base, booleanValue: typeof raw === 'boolean' ? raw : null };
    case 'RATING':
      return { ...base, ratingValue: typeof raw === 'number' ? Math.round(raw) : null };
    case 'MULTI_SELECT':
      return {
        ...base,
        multiSelectValue: Array.isArray(raw) ? (raw as string[]) : [],
      };
    case 'SELECT':
    default:
      return { ...base, textValue: typeof raw === 'string' ? raw : null };
  }
}
