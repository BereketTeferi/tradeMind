// =============================================================================
// TradeMind — Dynamic Analytics Engine
// =============================================================================
// Pure functions that compute analytics over custom field values. Given a
// list of trades (with their typed TradeCustomValue data), the engine
// aggregates by field value for ANY field type.
//
// No hardcoding — same code path runs for every field.
// =============================================================================

export type FieldValue = string | number | boolean | Date | string[] | null;

export interface TradeWithValue {
  id: string;
  symbol: string;
  direction: 'LONG' | 'SHORT';
  openDate: Date;
  pnl: number | null;
  riskReward: number | null;
  /** Map of fieldKey → value. For multi-select, an array. */
  customValues: Record<string, FieldValue>;
}

export interface FieldValueBreakdown {
  /** The value being broken down (e.g. "Calm", 5, true, "tag1"). */
  value: FieldValue;
  /** Human label for display. */
  label: string;
  tradeCount: number;
  winCount: number;
  lossCount: number;
  breakevenCount: number;
  winRate: number;     // 0..1
  netPnl: number;
  avgPnl: number;      // null if no closed trades
  avgRR: number | null;
}

/**
 * Aggregate a list of trades by a single field value.
 * For multi-select, a trade counts toward EVERY value it has.
 */
export function aggregateByFieldValue(
  trades: TradeWithValue[],
  fieldKey: string,
  options: {
    /** Ordered list of (value, label) pairs to ensure consistent output. */
    buckets?: Array<{ value: FieldValue; label: string }>;
  } = {},
): FieldValueBreakdown[] {
  const buckets = new Map<string, FieldValueBreakdown>();

  const ensureBucket = (val: FieldValue, label: string) => {
    const key = bucketKey(val);
    if (!buckets.has(key)) {
      buckets.set(key, {
        value: val,
        label,
        tradeCount: 0,
        winCount: 0,
        lossCount: 0,
        breakevenCount: 0,
        winRate: 0,
        netPnl: 0,
        avgPnl: 0,
        avgRR: null,
      });
    }
    return buckets.get(key)!;
  };

  // Pre-seed buckets so values with zero trades still appear
  if (options.buckets) {
    for (const b of options.buckets) ensureBucket(b.value, b.label);
  }

  // Helper: register a single trade's contribution to one bucket
  const recordTrade = (bucket: FieldValueBreakdown, trade: TradeWithValue) => {
    bucket.tradeCount++;
    const pnl = trade.pnl;
    if (pnl == null) return;
    if (pnl > 0) bucket.winCount++;
    else if (pnl < 0) bucket.lossCount++;
    else bucket.breakevenCount++;
    bucket.netPnl += pnl;
    if (trade.riskReward != null) {
      bucket.avgRR = bucket.avgRR == null ? trade.riskReward : (bucket.avgRR + trade.riskReward) / 2;
    }
  };

  for (const trade of trades) {
    const raw = trade.customValues[fieldKey];
    if (raw == null || raw === '' || (Array.isArray(raw) && raw.length === 0)) continue;

    if (Array.isArray(raw)) {
      // Multi-select: a trade contributes to every selected value
      for (const v of raw) {
        const bucket = ensureBucket(v, String(v));
        recordTrade(bucket, trade);
      }
    } else if (raw instanceof Date) {
      const bucket = ensureBucket(raw, raw.toLocaleDateString());
      recordTrade(bucket, trade);
    } else {
      const bucket = ensureBucket(raw, String(raw));
      recordTrade(bucket, trade);
    }
  }

  // Finalize: compute derived metrics
  const result = Array.from(buckets.values()).map((b) => {
    const closed = b.winCount + b.lossCount + b.breakevenCount;
    const winRate = closed > 0 ? b.winCount / closed : 0;
    const avgPnl = closed > 0 ? b.netPnl / closed : 0;
    return { ...b, winRate, avgPnl };
  });

  // Sort by trade count DESC (most-traded first), then by value
  result.sort((a, b) => {
    if (b.tradeCount !== a.tradeCount) return b.tradeCount - a.tradeCount;
    return String(a.value).localeCompare(String(b.value));
  });

  return result;
}

function bucketKey(val: FieldValue): string {
  if (val == null) return 'null';
  if (val instanceof Date) return val.toISOString();
  if (Array.isArray(val)) return val.slice().sort().join('|');
  return String(val);
}

// === Symbol Analytics ========================================================

export interface SymbolBreakdown {
  symbol: string;
  tradeCount: number;
  winRate: number;
  netPnl: number;
  avgRR: number | null;
}

export function aggregateBySymbol(trades: TradeWithValue[]): SymbolBreakdown[] {
  const map = new Map<string, SymbolBreakdown>();

  for (const t of trades) {
    let cur = map.get(t.symbol);
    if (!cur) {
      cur = {
        symbol: t.symbol,
        tradeCount: 0,
        winRate: 0,
        netPnl: 0,
        avgRR: null,
      };
      map.set(t.symbol, cur);
    }
    cur.tradeCount++;
    const pnl = t.pnl ?? 0;
    cur.netPnl += pnl;
    if (t.riskReward != null) {
      cur.avgRR = cur.avgRR == null ? t.riskReward : (cur.avgRR + t.riskReward) / 2;
    }
  }

  // Compute win rate (needs second pass since we need win count too)
  for (const [sym, b] of map.entries()) {
    const symTrades = trades.filter((t) => t.symbol === sym && t.pnl != null);
    const wins = symTrades.filter((t) => (t.pnl ?? 0) > 0).length;
    b.winRate = symTrades.length > 0 ? wins / symTrades.length : 0;
  }

  return Array.from(map.values()).sort((a, b) => b.netPnl - a.netPnl);
}

// === Trade Volume ============================================================

export interface VolumePoint {
  month: string;
  label: string;
  count: number;
}

export function computeTradeVolume(trades: TradeWithValue[], months = 12): VolumePoint[] {
  const buckets = new Map<string, number>();
  for (const t of trades) {
    const d = new Date(t.openDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  const sortedKeys = Array.from(buckets.keys()).sort();
  const last = sortedKeys.slice(-months);
  return last.map((k) => {
    const [y, m] = k.split('-');
    const monthIndex = parseInt(m!, 10) - 1;
    const monthName = new Date(parseInt(y!, 10), monthIndex, 1).toLocaleString(
      undefined,
      { month: 'short' },
    );
    return { month: k, label: `${monthName} ${y}`, count: buckets.get(k)! };
  });
}

// === Drawdown ================================================================

export interface DrawdownPoint {
  date: string;
  equity: number;
  peak: number;
  drawdown: number; // negative or zero
}

export function computeDrawdown(trades: TradeWithValue[]): DrawdownPoint[] {
  const sorted = trades
    .filter((t) => t.pnl != null)
    .slice()
    .sort((a, b) => new Date(a.openDate).getTime() - new Date(b.openDate).getTime());

  let cum = 0;
  let peak = 0;
  return sorted.map((t) => {
    cum += t.pnl ?? 0;
    if (cum > peak) peak = cum;
    return {
      date: t.openDate.toISOString(),
      equity: cum,
      peak,
      drawdown: cum - peak, // ≤ 0
    };
  });
}
