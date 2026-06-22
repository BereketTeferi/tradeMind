// Smoke-test for AI Insights engine.
// Run with: npx tsx scripts/test-insights.ts

import { generateInsights } from '../src/lib/services/insights';
import type { TradeWithValue } from '../src/lib/services/analytics';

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

const t = (
  id: string,
  pnl: number | null,
  symbol: string,
  values: Record<string, string | number | boolean | null>,
  daysAgo = 0,
): TradeWithValue => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    id,
    symbol,
    direction: pnl != null && pnl > 0 ? 'LONG' : 'SHORT',
    openDate: d,
    pnl,
    riskReward: pnl != null ? Math.abs(pnl) / 100 + 1 : null,
    customValues: values,
  };
};

const fields = [
  { id: '1', key: 'setup', name: 'Setup', type: 'SELECT' },
  { id: '2', key: 'confidence', name: 'Confidence', type: 'RATING' },
  { id: '3', key: 'followed_plan', name: 'Followed Plan', type: 'BOOLEAN' },
];

// === Empty / insufficient data =============================================

console.log('\n== insufficient data ==');
const empty = generateInsights([], fields, 'weekly');
expect('empty → no insights', empty.insights.length === 0);
expect('empty → tradeCount = 0', empty.tradeCount === 0);

const few = generateInsights(
  [t('1', 100, 'EURUSD', { setup: 'breakout', confidence: 4, followed_plan: true })],
  fields,
  'weekly',
);
expect('1 trade → no insights (below MIN_SAMPLE)', few.insights.length === 0);

// === Setup insights =======================================================

console.log('\n== setup insights ==');
const setupTrades: TradeWithValue[] = [
  // "breakout" is great
  t('1', 200, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }),
  t('2', 150, 'EURUSD', { setup: 'breakout', confidence: 4, followed_plan: true }),
  t('3', 100, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }),
  t('4', 80, 'GBPUSD', { setup: 'breakout', confidence: 4, followed_plan: true }),
  t('5', 50, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }),
  // "fomo" is terrible
  t('6', -200, 'EURUSD', { setup: 'fomo', confidence: 2, followed_plan: false }),
  t('7', -150, 'EURUSD', { setup: 'fomo', confidence: 1, followed_plan: false }),
  t('8', -100, 'GBPUSD', { setup: 'fomo', confidence: 2, followed_plan: false }),
  t('9', -50, 'EURUSD', { setup: 'fomo', confidence: 1, followed_plan: false }),
  t('10', -80, 'EURUSD', { setup: 'fomo', confidence: 2, followed_plan: false }),
];

const setupReport = generateInsights(setupTrades, fields, 'weekly');
const setupBest = setupReport.insights.find((i) => i.id === 'setup-best-setup');
expect('setup-best insight present', setupBest != null);
expect('best setup is "breakout"', setupBest?.title?.includes('breakout') ?? false);
expect('best is positive tone', setupBest?.tone === 'positive');

const setupWorst = setupReport.insights.find((i) => i.id === 'setup-worst-setup');
expect('setup-worst insight present', setupWorst != null);
expect('worst setup is "fomo"', setupWorst?.title?.includes('fomo') ?? false);
expect('worst is warning tone', setupWorst?.tone === 'warning');

// === Symbol insights =====================================================

console.log('\n== symbol insights ==');
const symbolHeavyTrades: TradeWithValue[] = [
  // EURUSD: net positive
  t('e1', 200, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }),
  t('e2', 150, 'EURUSD', { setup: 'breakout', confidence: 4, followed_plan: true }),
  t('e3', 100, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }),
  t('e4', 80, 'EURUSD', { setup: 'breakout', confidence: 4, followed_plan: true }),
  t('e5', 50, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }),
  // GBPUSD: net negative
  t('g1', -100, 'GBPUSD', { setup: 'fomo', confidence: 2, followed_plan: false }),
  t('g2', -150, 'GBPUSD', { setup: 'fomo', confidence: 1, followed_plan: false }),
  t('g3', -200, 'GBPUSD', { setup: 'fomo', confidence: 2, followed_plan: false }),
  t('g4', -80, 'GBPUSD', { setup: 'fomo', confidence: 1, followed_plan: false }),
  t('g5', -120, 'GBPUSD', { setup: 'fomo', confidence: 2, followed_plan: false }),
];
const symbolReport = generateInsights(symbolHeavyTrades, fields, 'weekly');
const symBest = symbolReport.insights.find((i) => i.id === 'symbol-best-EURUSD');
expect('EURUSD is best symbol', symBest != null);
const symWorst = symbolReport.insights.find((i) => i.id === 'symbol-worst-GBPUSD');
expect('GBPUSD is worst symbol', symWorst != null);

// === Discipline insights ==================================================

console.log('\n== discipline insights ==');
const discReport = generateInsights(setupTrades, fields, 'weekly');
const discPositive = discReport.insights.find((i) => i.id === 'setup-best-setup');
// Following: 200+150+100+80+50 = 580 over 5 trades
// Not following: -200-150-100-50-80 = -580 over 5 trades
const disc = discReport.insights.find((i) => i.id.startsWith('discipline-positive-'));
expect('discipline positive insight present', disc != null);
expect('positive tone', disc?.tone === 'positive');

// === Streak insights ======================================================

console.log('\n== streak insights ==');
const winStreak: TradeWithValue[] = Array.from({ length: 5 }, (_, i) =>
  t(`w${i}`, 100 + i * 50, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }, i),
);
const winReport = generateInsights(winStreak, fields, 'all');
const hot = winReport.insights.find((i) => i.id === 'streak-hot');
expect('hot streak insight present', hot != null);
expect('hot streak positive tone', hot?.tone === 'positive');

const lossStreak: TradeWithValue[] = Array.from({ length: 5 }, (_, i) =>
  t(`l${i}`, -(100 + i * 50), 'EURUSD', { setup: 'fomo', confidence: 1, followed_plan: false }, i),
);
const lossReport = generateInsights(lossStreak, fields, 'all');
const cold = lossReport.insights.find((i) => i.id === 'streak-cold');
expect('cold streak insight present', cold != null);
expect('cold streak warning tone', cold?.tone === 'warning');

// === Risk insights ========================================================

console.log('\n== risk insights ==');
const lowRrTrades: TradeWithValue[] = Array.from({ length: 6 }, (_, i) =>
  t(`lr${i}`, i % 2 === 0 ? 50 : -30, 'EURUSD', { setup: 'breakout', confidence: 4, followed_plan: true }, i),
);
// RR = 1.5 / 1.3 / 1.5 / 1.3 ... avg ~1.4 (below 1.5)
const lowRrReport = generateInsights(lowRrTrades, fields, 'all');
const lowRr = lowRrReport.insights.find((i) => i.id === 'risk-low-rr');
expect('low R:R warning present', lowRr != null);

// === Confidence correlation ===============================================

console.log('\n== confidence correlation ==');
const confTrades: TradeWithValue[] = [
  t('c1', 200, 'EURUSD', { confidence: 5 }),
  t('c2', 150, 'EURUSD', { confidence: 5 }),
  t('c3', -50, 'EURUSD', { confidence: 2 }),
  t('c4', -100, 'EURUSD', { confidence: 2 }),
  t('c5', 80, 'EURUSD', { confidence: 4 }),
];
const confReport = generateInsights(confTrades, fields, 'all');
const confPositive = confReport.insights.find((i) => i.id.startsWith('confidence-correlation-'));
expect('confidence correlation insight present', confPositive != null);
expect('positive tone', confPositive?.tone === 'positive');

// === Scope filtering ======================================================

console.log('\n== scope filtering ==');
const oldTrades: TradeWithValue[] = [
  t('o1', 200, 'EURUSD', { setup: 'breakout', confidence: 5, followed_plan: true }, 365), // 1 year ago
];
const oldReport = generateInsights(oldTrades, fields, 'weekly');
expect('weekly scope excludes 1-year-old trade', oldReport.tradeCount === 0);

const oldMonthly = generateInsights(oldTrades, fields, 'monthly');
expect('monthly scope excludes 1-year-old trade', oldMonthly.tradeCount === 0);

const oldAll = generateInsights(oldTrades, fields, 'all');
expect('all scope includes 1-year-old trade', oldAll.tradeCount === 1);

// === Sorting & confidence =================================================

console.log('\n== insights sorted by confidence ==');
const finalReport = generateInsights(setupTrades, fields, 'weekly');
for (let i = 1; i < finalReport.insights.length; i++) {
  expect(
    `insight ${i - 1} >= insight ${i} confidence`,
    finalReport.insights[i - 1]!.confidence >= finalReport.insights[i]!.confidence,
  );
}

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
