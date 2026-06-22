'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import type { Prisma } from '@prisma/client';
import {
  aggregateByFieldValue,
  aggregateBySymbol,
  computeTradeVolume,
  computeDrawdown,
  type TradeWithValue,
} from '@/lib/services/analytics';
import type { FieldType, ValidationRules } from '@/lib/field-types';

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Error('Unauthorized');
  return session.user.id;
}

/**
 * Fetch all trades with their custom values, mapped to TradeWithValue[].
 * Wrapped in unstable_cache so the same fetch is reused for all analytics
 * calls within a request lifecycle. Cache is invalidated when trades change.
 */
const fetchTradesForAnalytics = unstable_cache(
  async (userId: string) => {
    return prisma.trade.findMany({
      where: { userId },
      select: {
        id: true,
        symbol: true,
        direction: true,
        openDate: true,
        pnl: true,
        riskReward: true,
        values: { select: { fieldId: true, textValue: true, numberValue: true, dateValue: true, booleanValue: true, ratingValue: true, multiSelectValue: true, field: { select: { key: true } } } },
      },
    });
  },
  ['analytics-trades'],
  { revalidate: 60, tags: ['analytics'] },
);

export async function getTradesForAnalytics(): Promise<TradeWithValue[]> {
  const userId = await requireUser();
  const rows = await fetchTradesForAnalytics(userId);
  return rows.map((t) => {
    const customValues: Record<string, unknown> = {};
    for (const v of t.values) {
      const k = v.field.key;
      if (v.textValue != null) customValues[k] = v.textValue;
      else if (v.numberValue != null) customValues[k] = v.numberValue;
      else if (v.dateValue != null) customValues[k] = v.dateValue;
      else if (v.booleanValue != null) customValues[k] = v.booleanValue;
      else if (v.ratingValue != null) customValues[k] = v.ratingValue;
      else if (v.multiSelectValue && v.multiSelectValue.length) customValues[k] = v.multiSelectValue;
    }
    return {
      id: t.id,
      symbol: t.symbol,
      direction: t.direction,
      openDate: t.openDate,
      pnl: t.pnl,
      riskReward: t.riskReward,
      customValues: customValues as TradeWithValue['customValues'],
    };
  });
}

export async function getFieldAnalytics(fieldId: string) {
  const userId = await requireUser();

  const field = await prisma.customField.findFirst({
    where: { id: fieldId, userId },
    include: { options: { orderBy: { order: 'asc' } } },
  });
  if (!field) throw new Error('Field not found');

  const trades = await getTradesForAnalytics();

  // For SELECT / MULTI_SELECT, seed buckets with all options so empty values still show
  const buckets =
    field.type === 'SELECT' || field.type === 'MULTI_SELECT'
      ? field.options.map((o) => ({ value: o.value, label: o.label }))
      : undefined;

  return {
    field: {
      id: field.id,
      key: field.key,
      name: field.name,
      type: field.type,
      options: field.options.map((o) => ({ value: o.value, label: o.label })),
    },
    breakdown: aggregateByFieldValue(trades, field.key, { buckets }),
  };
}

export async function getSymbolAnalytics() {
  await requireUser();
  const trades = await getTradesForAnalytics();
  return aggregateBySymbol(trades);
}

export async function getTradeVolume(months = 12) {
  await requireUser();
  const trades = await getTradesForAnalytics();
  return computeTradeVolume(trades, months);
}

export async function getDrawdown() {
  await requireUser();
  const trades = await getTradesForAnalytics();
  return computeDrawdown(trades);
}

/**
 * Invalidate analytics cache. Call this from trade CRUD actions.
 */
export async function invalidateAnalyticsCache() {
  revalidateTag('analytics');
}
