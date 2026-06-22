// Smoke-test for the dashboard analytics service.
// Run with: npx tsx scripts/test-dashboard.ts

import {
  computeDashboardKpis,
  computeCurrentStreak,
  computeEquityCurve,
  computeMonthlyPerformance,
  computeWinLossDistribution,
  comparePeriods,
  type TradeLike,
} from '../src/lib/services/dashboard';

let pass = 0;
let fail = 0;
function expect(label: string, condition: boolean) {
  if (condition) {
    pass++;
    console.log(`  ✓ ${label}`);
  } else {
    fail++;
    console.log(`  ✗ ${label}`);
  }
}

// === Test fixtures ===========================================================

const t = (overrides: { openDate: string } & Partial<Omit<TradeLike, 'openDate'>>): TradeLike => ({
  direction: 'LONG',
  pnl: 100,
  riskReward: 2,
  ...overrides,
  openDate: new Date(overrides.openDate),
});

const mixedTrades: TradeLike[] = [
  t({ openDate: '2026-01-05', pnl: 200 }),
  t({ openDate: '2026-01-10', pnl: -50 }),
  t({ openDate: '2026-01-15', pnl: 300 }),
  t({ openDate: '2026-01-20', pnl: 100 }),
  t({ openDate: '2026-01-25', pnl: -150 }),
  t({ openDate: '2026-02-01', pnl: 250 }),
  t({ openDate: '2026-02-05', pnl: 0 }), // breakeven
  t({ openDate: '2026-02-10', pnl: null }), // open
  t({ openDate: '2026-02-15', pnl: 80 }),
];

// === KPIs ====================================================================

console.log('\n== computeDashboardKpis ==');
const kpis = computeDashboardKpis(mixedTrades);
expect('total trades = 9', kpis.totalTrades === 9);
expect('closed trades = 8', kpis.closedTrades === 8);
expect('net profit = 730', kpis.netProfit === 200 - 50 + 300 + 100 - 150 + 250 + 0 + 80); // 730
expect('largest win = 300', kpis.largestWin === 300);
expect('largest loss = -150', kpis.largestLoss === -150);
expect(
  'win rate = 5/8',
  Math.abs(kpis.winRate - 5 / 8) < 0.001,
);
expect(
  'profit factor = 930/200 = 4.65',
  Math.abs(kpis.profitFactor - 4.65) < 0.001,
);
expect(
  'avg RR = 2.0',
  kpis.averageRR != null && Math.abs(kpis.averageRR - 2.0) < 0.001,
);

// === Streak ==================================================================

console.log('\n== computeCurrentStreak ==');
const allWins = [t({ openDate: '2026-01-01', pnl: 100 }), t({ openDate: '2026-01-05', pnl: 200 })];
expect('all wins sorted desc → 2 win streak', computeCurrentStreak(allWins).count === 2);
expect('win streak type', computeCurrentStreak(allWins).type === 'win');

const mixed = [t({ openDate: '2026-01-01', pnl: -50 }), t({ openDate: '2026-01-05', pnl: -100 })];
expect('all losses → 2 loss streak', computeCurrentStreak(mixed).count === 2);
expect('loss streak type', computeCurrentStreak(mixed).type === 'loss');

// Streak should ignore older non-matching trades
const streakBroken = [
  t({ openDate: '2026-01-01', pnl: 100 }),
  t({ openDate: '2026-01-05', pnl: -100 }),
  t({ openDate: '2026-01-10', pnl: 100 }),
  t({ openDate: '2026-01-15', pnl: 100 }),
];
const s = computeCurrentStreak(streakBroken);
expect('streak broken then resumed → 2', s.count === 2);
expect('streak type = win', s.type === 'win');

expect('empty → none', computeCurrentStreak([]).type === 'none');

// === Equity Curve ============================================================

console.log('\n== computeEquityCurve ==');
const curve = computeEquityCurve(mixedTrades);
expect('9 trades → 8 closed in curve (1 open)', curve.length === 8);
expect('first cumulative = 200', curve[0]!.cumulative === 200);
expect('second cumulative = 150', curve[1]!.cumulative === 150);
expect('last cumulative = net', curve[curve.length - 1]!.cumulative === kpis.netProfit);

// === Monthly Performance =====================================================

console.log('\n== computeMonthlyPerformance ==');
const monthly = computeMonthlyPerformance(mixedTrades, 12);
expect('2 months', monthly.length === 2);
expect('first month = 2026-01', monthly[0]!.month === '2026-01');
expect('Jan net = 400', monthly[0]!.netPnl === 400);
expect('Jan trades = 5', monthly[0]!.tradeCount === 5);
expect('Jan wins = 3', monthly[0]!.winCount === 3);
expect('Feb net = 330', monthly[1]!.netPnl === 330);

// === Win/Loss Distribution ====================================================

console.log('\n== computeWinLossDistribution ==');
const dist = computeWinLossDistribution(mixedTrades);
expect('4 categories', dist.length === 4);
const byName = Object.fromEntries(dist.map((s) => [s.name, s.value]));
expect('wins = 5', byName.Win === 5);
expect('losses = 2', byName.Loss === 2);
expect('breakeven = 1', byName.Breakeven === 1);
expect('open = 1', byName.Open === 1);

// === Period comparison ========================================================

console.log('\n== comparePeriods ==');
const lastMonth = mixedTrades.filter((t) => t.openDate.getMonth() === 1); // Feb
const thisMonth = mixedTrades.filter((t) => t.openDate.getMonth() === 0); // Jan
const cmp = comparePeriods(thisMonth, lastMonth, 'netProfit');
expect('current - previous = 400 - 330', cmp.delta === 400 - 330);
expect(
  'positive deltaPct',
  cmp.deltaPct > 0,
);

const cmpWR = comparePeriods(thisMonth, lastMonth, 'winRate');
expect('Jan win rate = 3/5 = 0.6', Math.abs(cmpWR.current - 0.6) < 0.001);

// Empty periods
const emptyCmp = comparePeriods([], thisMonth, 'netProfit');
expect('empty current → deltaPct = -Infinity or 0', Number.isFinite(emptyCmp.deltaPct) || emptyCmp.deltaPct === -Infinity);

// === Edge cases ==============================================================

console.log('\n== edge cases ==');
const emptyKpis = computeDashboardKpis([]);
expect('empty → winRate 0', emptyKpis.winRate === 0);
expect('empty → profitFactor 0', emptyKpis.profitFactor === 0);
expect('empty → avgRR null', emptyKpis.averageRR === null);
expect('empty → largestWin 0', emptyKpis.largestWin === 0);

const onlyWins = [t({ openDate: '2026-01-01', pnl: 100 })];
expect('only wins → profitFactor = Infinity', computeDashboardKpis(onlyWins).profitFactor === Infinity);

const onlyLosses = [t({ openDate: '2026-01-01', pnl: -100 })];
expect('only losses → profitFactor = 0', computeDashboardKpis(onlyLosses).profitFactor === 0);

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
