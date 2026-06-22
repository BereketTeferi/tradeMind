// =============================================================================
// TradeMind — Dashboard analytics service
// =============================================================================
// Pure functions that compute dashboard KPIs and chart data from a list of
// trades. Used by /dashboard and Phase 7's dynamic analytics engine.
// =============================================================================

export interface TradeLike {
  openDate: Date;
  pnl: number | null;
  riskReward: number | null;
  direction: 'LONG' | 'SHORT';
}

// === KPIs ====================================================================

export interface DashboardKpis {
  netProfit: number;
  winRate: number;          // 0..1
  profitFactor: number;     // gross profit / |gross loss|
  averageRR: number | null; // mean of non-null riskReward
  totalTrades: number;
  closedTrades: number;
  currentStreak: { type: 'win' | 'loss' | 'none'; count: number };
  largestWin: number;
  largestLoss: number; // negative
}

export function computeDashboardKpis(trades: TradeLike[]): DashboardKpis {
  const closed = trades.filter((t) => t.pnl != null);
  const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
  const losses = closed.filter((t) => (t.pnl ?? 0) < 0);

  const netProfit = closed.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const grossProfit = wins.reduce((s, t) => s + (t.pnl ?? 0), 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + (t.pnl ?? 0), 0));
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

  const rrValues = closed
    .map((t) => t.riskReward)
    .filter((v): v is number => v != null && Number.isFinite(v));
  const averageRR = rrValues.length > 0 ? rrValues.reduce((s, v) => s + v, 0) / rrValues.length : null;

  const winRate = closed.length > 0 ? wins.length / closed.length : 0;
  const largestWin = wins.length > 0 ? Math.max(...wins.map((t) => t.pnl!)) : 0;
  const largestLoss = losses.length > 0 ? Math.min(...losses.map((t) => t.pnl!)) : 0;

  return {
    netProfit,
    winRate,
    profitFactor,
    averageRR,
    totalTrades: trades.length,
    closedTrades: closed.length,
    currentStreak: computeCurrentStreak(closed),
    largestWin,
    largestLoss,
  };
}

// === Streak ==================================================================

export function computeCurrentStreak(
  closed: TradeLike[],
): { type: 'win' | 'loss' | 'none'; count: number } {
  if (closed.length === 0) return { type: 'none', count: 0 };

  // Sort by openDate DESC (most recent first)
  const sorted = [...closed].sort(
    (a, b) => new Date(b.openDate).getTime() - new Date(a.openDate).getTime(),
  );

  const first = sorted[0]!;
  const isWin = (first.pnl ?? 0) > 0;
  const isLoss = (first.pnl ?? 0) < 0;

  if (!isWin && !isLoss) return { type: 'none', count: 0 };

  let count = 0;
  for (const t of sorted) {
    const pnl = t.pnl ?? 0;
    if (isWin && pnl > 0) count++;
    else if (isLoss && pnl < 0) count++;
    else break;
  }

  return { type: isWin ? 'win' : 'loss', count };
}

// === Equity Curve ============================================================

export interface EquityPoint {
  date: string;     // ISO
  cumulative: number;
  tradePnl: number;
  symbol: string;
  direction: 'LONG' | 'SHORT';
}

export function computeEquityCurve(trades: TradeLike[]): EquityPoint[] {
  const closed = trades
    .filter((t) => t.pnl != null)
    .slice()
    .sort((a, b) => new Date(a.openDate).getTime() - new Date(b.openDate).getTime());

  let cumulative = 0;
  return closed.map((t) => {
    cumulative += t.pnl ?? 0;
    return {
      date: t.openDate.toISOString(),
      cumulative,
      tradePnl: t.pnl!,
      symbol: (t as TradeLike & { symbol?: string }).symbol ?? '',
      direction: t.direction,
    };
  });
}

// === Monthly Performance =====================================================

export interface MonthlyPoint {
  month: string; // "2026-01"
  label: string; // "Jan 2026"
  netPnl: number;
  tradeCount: number;
  winCount: number;
}

export function computeMonthlyPerformance(
  trades: TradeLike[],
  months = 12,
): MonthlyPoint[] {
  const closed = trades.filter((t) => t.pnl != null);
  if (closed.length === 0) return [];

  // Bucket by YYYY-MM
  const buckets = new Map<string, { netPnl: number; tradeCount: number; winCount: number }>();
  for (const t of closed) {
    const d = new Date(t.openDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const cur = buckets.get(key) ?? { netPnl: 0, tradeCount: 0, winCount: 0 };
    cur.netPnl += t.pnl ?? 0;
    cur.tradeCount += 1;
    if ((t.pnl ?? 0) > 0) cur.winCount += 1;
    buckets.set(key, cur);
  }

  // Take last N months, sorted oldest → newest
  const sortedKeys = Array.from(buckets.keys()).sort();
  const last = sortedKeys.slice(-months);
  return last.map((k) => {
    const b = buckets.get(k)!;
    const [y, m] = k.split('-');
    const monthIndex = parseInt(m!, 10) - 1;
    const monthName = new Date(parseInt(y!, 10), monthIndex, 1).toLocaleString(
      undefined,
      { month: 'short' },
    );
    return {
      month: k,
      label: `${monthName} ${y}`,
      netPnl: b.netPnl,
      tradeCount: b.tradeCount,
      winCount: b.winCount,
    };
  });
}

// === Win / Loss Distribution =================================================

export interface WinLossSlice {
  name: 'Win' | 'Loss' | 'Breakeven' | 'Open';
  value: number;
  color: string;
}

export function computeWinLossDistribution(trades: TradeLike[]): WinLossSlice[] {
  let win = 0;
  let loss = 0;
  let breakeven = 0;
  let open = 0;
  for (const t of trades) {
    if (t.pnl == null) open++;
    else if (t.pnl > 0) win++;
    else if (t.pnl < 0) loss++;
    else breakeven++;
  }
  return [
    { name: 'Win' as const, value: win, color: '#10b981' },
    { name: 'Loss' as const, value: loss, color: '#ef4444' },
    { name: 'Breakeven' as const, value: breakeven, color: '#6b7280' },
    { name: 'Open' as const, value: open, color: '#3b82f6' },
  ].filter((s) => s.value > 0);
}

// === Period comparison =======================================================

export interface PeriodComparison {
  metric: 'netProfit' | 'winRate' | 'profitFactor' | 'averageRR';
  current: number;
  previous: number;
  delta: number; // absolute change
  deltaPct: number; // relative change (Infinity handled gracefully)
}

export function comparePeriods(
  currentTrades: TradeLike[],
  previousTrades: TradeLike[],
  metric: PeriodComparison['metric'],
): PeriodComparison {
  const computeMetric = (trades: TradeLike[]): number => {
    const closed = trades.filter((t) => t.pnl != null);
    if (metric === 'netProfit') {
      return closed.reduce((s, t) => s + (t.pnl ?? 0), 0);
    }
    if (metric === 'winRate') {
      if (closed.length === 0) return 0;
      const wins = closed.filter((t) => (t.pnl ?? 0) > 0).length;
      return wins / closed.length;
    }
    if (metric === 'profitFactor') {
      const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
      const losses = closed.filter((t) => (t.pnl ?? 0) < 0);
      const gp = wins.reduce((s, t) => s + (t.pnl ?? 0), 0);
      const gl = Math.abs(losses.reduce((s, t) => s + (t.pnl ?? 0), 0));
      return gl > 0 ? gp / gl : gp > 0 ? Infinity : 0;
    }
    // averageRR
    const rrs = closed
      .map((t) => t.riskReward)
      .filter((v): v is number => v != null && Number.isFinite(v));
    return rrs.length > 0 ? rrs.reduce((s, v) => s + v, 0) / rrs.length : 0;
  };

  const current = computeMetric(currentTrades);
  const previous = computeMetric(previousTrades);
  const delta = current - previous;
  const deltaPct =
    previous === 0 ? (current === 0 ? 0 : Infinity) : (current - previous) / Math.abs(previous);

  return { metric, current, previous, delta, deltaPct };
}
