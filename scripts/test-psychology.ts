// Smoke-test for psychology service.
// Run with: npx tsx scripts/test-psychology.ts

import {
  detectPsychologyFields,
  computeDisciplineScore,
  computeEmotionConfidenceHeatmap,
  computeConfidenceCorrelation,
  isPsychologyField,
} from '../src/lib/services/psychology';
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

// === isPsychologyField ======================================================

console.log('\n== isPsychologyField ==');
expect('"emotion" detected', isPsychologyField('Emotion', 'emotion'));
expect('"Confidence" detected', isPsychologyField('Confidence', 'confidence'));
expect('"Followed Plan" detected', isPsychologyField('Followed Plan', 'followed_plan'));
expect('"Stress Level" detected', isPsychologyField('Stress Level', 'stress_level'));
expect('"Setup" not detected', !isPsychologyField('Setup', 'setup'));
expect('"Symbol" not detected', !isPsychologyField('Symbol', 'symbol'));

// === detectPsychologyFields ================================================

console.log('\n== detectPsychologyFields ==');
const fields = [
  { id: '1', key: 'emotion', name: 'Emotion', type: 'SELECT' },
  { id: '2', key: 'confidence', name: 'Confidence', type: 'RATING' },
  { id: '3', key: 'followed_plan', name: 'Followed Plan', type: 'BOOLEAN' },
  { id: '4', key: 'stress_level', name: 'Stress Level', type: 'RATING' },
  { id: '5', key: 'setup', name: 'Setup', type: 'SELECT' }, // not psychology
];
const detected = detectPsychologyFields(fields);
expect('emotion detected', detected.emotionField?.key === 'emotion');
expect('confidence detected', detected.confidenceField?.key === 'confidence');
expect('discipline detected', detected.disciplineField?.key === 'followed_plan');
expect('stress detected', detected.stressField?.key === 'stress_level');
expect('setup not in any category',
  detected.emotionField?.key !== 'setup' &&
  detected.confidenceField?.key !== 'setup' &&
  detected.disciplineField?.key !== 'setup' &&
  detected.stressField?.key !== 'setup' &&
  !detected.other.find(f => f.key === 'setup'),
);

// === computeDisciplineScore ================================================

console.log('\n== computeDisciplineScore ==');
const t = (
  id: string,
  pnl: number | null,
  values: Record<string, string | number | boolean | null>,
): TradeWithValue => ({
  id,
  symbol: 'X',
  direction: 'LONG',
  openDate: new Date(),
  pnl,
  riskReward: null,
  customValues: values,
});

const discTrades: TradeWithValue[] = [
  t('1', 200, { followed_plan: true }),
  t('2', 100, { followed_plan: true }),
  t('3', -50, { followed_plan: false }),
  t('4', -100, { followed_plan: false }),
  t('5', null, {}), // no value
];
const score = computeDisciplineScore(discTrades, 'followed_plan');
expect('total = 4 (excludes no-value)', score.totalTrades === 4);
expect('followed = 2', score.followedTrades === 2);
expect('score = 0.5', score.score === 0.5);
expect('avg followed pnl = 150', score.avgPnlFollowed === 150);
expect('avg not-followed pnl = -75', score.avgPnlNotFollowed === -75);

const empty = computeDisciplineScore([], 'followed_plan');
expect('empty → 0', empty.score === 0);

// === computeConfidenceCorrelation ==========================================

console.log('\n== computeConfidenceCorrelation ==');
const confTrades: TradeWithValue[] = [
  t('1', 200, { confidence: 5 }),
  t('2', 100, { confidence: 5 }),
  t('3', -50, { confidence: 3 }),
  t('4', -100, { confidence: 2 }),
  t('5', 50, { confidence: 4 }),
];
const corr = computeConfidenceCorrelation(confTrades, 'confidence');
expect('4 distinct confidence levels', corr.length === 4);
const corr5 = corr.find((c) => c.confidence === 5);
expect('Confidence 5: 2 trades', corr5?.tradeCount === 2);
expect('Confidence 5: avgPnl = 150', corr5?.avgPnl === 150);
expect('Confidence 5: 100% win', corr5?.winRate === 1);
const corr2 = corr.find((c) => c.confidence === 2);
expect('Confidence 2: avgPnl = -100', corr2?.avgPnl === -100);

// === computeEmotionConfidenceHeatmap ======================================

console.log('\n== computeEmotionConfidenceHeatmap ==');
const heatTrades: TradeWithValue[] = [
  t('1', 100, { emotion: 'calm', confidence: 5 }),
  t('2', 50, { emotion: 'calm', confidence: 5 }),
  t('3', -30, { emotion: 'calm', confidence: 3 }),
  t('4', -100, { emotion: 'anxious', confidence: 2 }),
  t('5', 200, { emotion: 'calm', confidence: 5 }),
  t('6', -200, { emotion: 'greedy', confidence: 4 }),
];
const heat = computeEmotionConfidenceHeatmap(heatTrades, 'emotion', 'confidence', 'avgPnl');
expect('3 x-labels (emotions)', heat.xLabels.length === 3);
expect('X-sorted alphabetically', heat.xLabels[0] === 'anxious');
expect('Y-sorted numerically', heat.yLabels[0] === 2);

const calm5 = heat.cells.find((c) => c.x === 'calm' && c.y === 5);
expect('calm×5: 3 trades', calm5?.count === 3);
expect('calm×5: avgPnl = 116.67', calm5 != null && Math.abs(calm5.value - 116.67) < 0.5);

const anxious2 = heat.cells.find((c) => c.x === 'anxious' && c.y === 2);
expect('anxious×2: 1 trade', anxious2?.count === 1);
expect('anxious×2: avgPnl = -100', anxious2?.value === -100);

const empty2 = computeEmotionConfidenceHeatmap([], 'emotion', 'confidence', 'avgPnl');
expect('empty heatmap → 0 labels', empty2.xLabels.length === 0 && empty2.yLabels.length === 0);

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
