// Smoke-test for the dynamic analytics engine.
// Run with: npx tsx scripts/test-analytics.ts

import {
  aggregateByFieldValue,
  aggregateBySymbol,
  computeTradeVolume,
  computeDrawdown,
  type TradeWithValue,
} from '../src/lib/services/analytics';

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
  symbol: string,
  pnl: number | null,
  customValues: Record<string, string | number | boolean | string[] | null>,
): TradeWithValue => ({
  id: Math.random().toString(),
  symbol,
  direction: pnl != null && pnl > 0 ? 'LONG' : 'SHORT',
  openDate: new Date('2026-01-15'),
  pnl,
  riskReward: pnl != null ? Math.abs(pnl) / 100 : null,
  customValues,
});

// === Field Analytics: SELECT ================================================

console.log('\n== aggregateByFieldValue (SELECT) ==');
const emotionTrades: TradeWithValue[] = [
  t('EURUSD', 200, { emotion: 'calm' }),
  t('EURUSD', 100, { emotion: 'calm' }),
  t('EURUSD', -50, { emotion: 'anxious' }),
  t('EURUSD', -100, { emotion: 'anxious' }),
  t('EURUSD', 300, { emotion: 'calm' }),
  t('EURUSD', 50, { emotion: 'greedy' }),
];
const emotionResult = aggregateByFieldValue(emotionTrades, 'emotion', {
  buckets: [
    { value: 'calm', label: 'Calm' },
    { value: 'anxious', label: 'Anxious' },
    { value: 'greedy', label: 'Greedy' },
  ],
});
expect('3 buckets seeded', emotionResult.length === 3);
const calm = emotionResult.find((b) => b.label === 'Calm');
expect('Calm: 3 trades', calm?.tradeCount === 3);
expect('Calm: netPnl = 600', calm?.netPnl === 600);
expect('Calm: 100% win', calm?.winRate === 1);
expect('Calm: avgPnl = 200', calm?.avgPnl === 200);

const anxious = emotionResult.find((b) => b.label === 'Anxious');
expect('Anxious: 2 trades', anxious?.tradeCount === 2);
expect('Anxious: netPnl = -150', anxious?.netPnl === -150);
expect('Anxious: 0% win', anxious?.winRate === 0);

const greedy = emotionResult.find((b) => b.label === 'Greedy');
expect('Greedy: 1 trade', greedy?.tradeCount === 1);
expect('Greedy: netPnl = 50', greedy?.netPnl === 50);

// === Field Analytics: NUMBER / RATING =======================================

console.log('\n== aggregateByFieldValue (NUMBER) ==');
const confidenceTrades: TradeWithValue[] = [
  t('A', 200, { confidence: 5 }),
  t('A', -50, { confidence: 3 }),
  t('A', 100, { confidence: 4 }),
  t('A', -100, { confidence: 2 }),
  t('A', 50, { confidence: 5 }),
];
const confidenceResult = aggregateByFieldValue(confidenceTrades, 'confidence');
expect('4 distinct confidence levels', confidenceResult.length === 4);
const conf5 = confidenceResult.find((b) => b.value === 5);
expect('Confidence 5: 2 trades', conf5?.tradeCount === 2);
expect('Confidence 5: netPnl = 250', conf5?.netPnl === 250);

// === Field Analytics: BOOLEAN ===============================================

console.log('\n== aggregateByFieldValue (BOOLEAN) ==');
const followedPlanTrades: TradeWithValue[] = [
  t('A', 200, { followedPlan: true }),
  t('A', 100, { followedPlan: true }),
  t('A', -150, { followedPlan: false }),
  t('A', -50, { followedPlan: false }),
];
const fpResult = aggregateByFieldValue(followedPlanTrades, 'followedPlan');
expect('2 buckets (true/false)', fpResult.length === 2);
const fpTrue = fpResult.find((b) => b.value === true);
expect('True: 2 trades', fpTrue?.tradeCount === 2);
expect('True: 100% win', fpTrue?.winRate === 1);
expect('False: 0% win', fpResult.find((b) => b.value === false)?.winRate === 0);

// === Field Analytics: MULTI_SELECT ==========================================

console.log('\n== aggregateByFieldValue (MULTI_SELECT) ==');
const tagTrades: TradeWithValue[] = [
  t('A', 100, { tags: ['breakout', 'news'] }),
  t('A', 200, { tags: ['breakout'] }),
  t('A', -50, { tags: ['news'] }),
  t('A', 50, { tags: ['breakout', 'fomo'] }),
];
const tagResult = aggregateByFieldValue(tagTrades, 'tags', {
  buckets: [
    { value: 'breakout', label: 'Breakout' },
    { value: 'news', label: 'News' },
    { value: 'fomo', label: 'FOMO' },
  ],
});
expect('3 buckets', tagResult.length === 3);
const breakout = tagResult.find((b) => b.label === 'Breakout');
expect('Breakout: 3 trades (counts multi-tag)', breakout?.tradeCount === 3);
expect('Breakout: netPnl = 350', breakout?.netPnl === 350);
const news = tagResult.find((b) => b.label === 'News');
expect('News: 2 trades', news?.tradeCount === 2);
expect('News: netPnl = 50', news?.netPnl === 50);

// === Empty / missing values =================================================

console.log('\n== empty / missing values ==');
const noEmotion = aggregateByFieldValue(
  [t('A', 100, {}), t('A', -50, {})],
  'emotion',
  { buckets: [{ value: 'calm', label: 'Calm' }] },
);
expect('Missing values → empty buckets', noEmotion.length === 1);
expect('Calm: 0 trades', noEmotion[0]!.tradeCount === 0);

// === Symbol analytics =======================================================

console.log('\n== aggregateBySymbol ==');
const symbolTrades: TradeWithValue[] = [
  t('EURUSD', 200, {}),
  t('EURUSD', -50, {}),
  t('EURUSD', 100, {}),
  t('GBPJPY', 300, {}),
  t('GBPJPY', -100, {}),
  t('XAUUSD', 50, {}),
];
const symbolResult = aggregateBySymbol(symbolTrades);
expect('3 symbols', symbolResult.length === 3);
expect('Sorted by netPnl desc (EURUSD=250 first)', symbolResult[0]!.symbol === 'EURUSD');
expect('EURUSD netPnl = 250', symbolResult[0]!.netPnl === 250);
expect('EURUSD winRate = 2/3', Math.abs(symbolResult[0]!.winRate - 2 / 3) < 0.001);
expect('GBPJPY netPnl = 200', symbolResult.find((s) => s.symbol === 'GBPJPY')?.netPnl === 200);
expect('XAUUSD netPnl = 50', symbolResult.find((s) => s.symbol === 'XAUUSD')?.netPnl === 50);

// === Trade volume ===========================================================

console.log('\n== computeTradeVolume ==');
const volumeTrades: TradeWithValue[] = [
  { ...t('A', 100, {}), openDate: new Date('2026-01-05') },
  { ...t('A', 100, {}), openDate: new Date('2026-01-15') },
  { ...t('A', 100, {}), openDate: new Date('2026-02-01') },
  { ...t('A', 100, {}), openDate: new Date('2026-02-20') },
  { ...t('A', 100, {}), openDate: new Date('2026-02-25') },
  { ...t('A', 100, {}), openDate: new Date('2026-03-01') },
];
const volume = computeTradeVolume(volumeTrades, 12);
expect('3 months', volume.length === 3);
expect('Jan: 2 trades', volume[0]!.count === 2);
expect('Feb: 3 trades', volume[1]!.count === 3);
expect('Mar: 1 trade', volume[2]!.count === 1);

// === Drawdown ===============================================================

console.log('\n== computeDrawdown ==');
const ddTrades: TradeWithValue[] = [
  { ...t('A', 100, {}), openDate: new Date('2026-01-01') },  // equity 100, peak 100, dd 0
  { ...t('A', 200, {}), openDate: new Date('2026-01-02') },  // equity 300, peak 300, dd 0
  { ...t('A', -150, {}), openDate: new Date('2026-01-03') }, // equity 150, peak 300, dd -150
  { ...t('A', -100, {}), openDate: new Date('2026-01-04') }, // equity 50, peak 300, dd -250
  { ...t('A', 300, {}), openDate: new Date('2026-01-05') },  // equity 350, peak 350, dd 0
];
const dd = computeDrawdown(ddTrades);
expect('5 points', dd.length === 5);
expect('Peak reaches 350', dd[dd.length - 1]!.peak === 350);
expect('Max drawdown = -250', Math.min(...dd.map((p) => p.drawdown)) === -250);
expect('Final dd = 0 (recovered)', dd[dd.length - 1]!.drawdown === 0);

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
