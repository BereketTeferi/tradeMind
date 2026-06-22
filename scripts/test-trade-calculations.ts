// Quick smoke-test for trade calculations.
// Run with: npx tsx scripts/test-trade-calculations.ts
// (No DB needed.)

import {
  computePnl,
  computeRiskReward,
  computeDuration,
  computeAll,
  formatDuration,
  formatPrice,
} from '../src/lib/trade-calculations';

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

console.log('\n== computePnl ==');
// Long
expect(
  'Long profit (exit > entry)',
  computePnl({
    direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: 110,
    stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
  }) === 10,
);
expect(
  'Long loss (exit < entry)',
  computePnl({
    direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: 90,
    stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
  }) === -10,
);
// Short
expect(
  'Short profit (exit < entry)',
  computePnl({
    direction: 'SHORT', quantity: 1, entryPrice: 100, exitPrice: 90,
    stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
  }) === 10,
);
expect(
  'Short loss (exit > entry)',
  computePnl({
    direction: 'SHORT', quantity: 1, entryPrice: 100, exitPrice: 110,
    stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
  }) === -10,
);
// Qty
expect(
  'Quantity 2 doubles P&L',
  computePnl({
    direction: 'LONG', quantity: 2, entryPrice: 100, exitPrice: 110,
    stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
  }) === 20,
);
// Null inputs
expect(
  'No entry → null',
  computePnl({
    direction: 'LONG', quantity: 1, entryPrice: null, exitPrice: 110,
    stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
  }) === null,
);
expect(
  'No exit → null',
  computePnl({
    direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: null,
    stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
  }) === null,
);

console.log('\n== computeRiskReward ==');
expect(
  '1:2 RR',
  computeRiskReward({
    direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: null,
    stopLoss: 95, takeProfit: 110, openDate: null, closeDate: null,
  }) === 2,
);
expect(
  '3:1 RR',
  computeRiskReward({
    direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: null,
    stopLoss: 90, takeProfit: 130, openDate: null, closeDate: null,
  }) === 3,
);
expect(
  'Missing stop → null',
  computeRiskReward({
    direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: null,
    stopLoss: null, takeProfit: 110, openDate: null, closeDate: null,
  }) === null,
);
expect(
  'Stop at entry → null (avoid div by 0)',
  computeRiskReward({
    direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: null,
    stopLoss: 100, takeProfit: 110, openDate: null, closeDate: null,
  }) === null,
);

console.log('\n== computeDuration ==');
const open = new Date('2026-01-15T10:00:00Z');
const close30m = new Date('2026-01-15T10:30:00Z');
const close2h = new Date('2026-01-15T12:00:00Z');
expect('30 minutes', computeDuration({
  direction: 'LONG', quantity: 1, entryPrice: null, exitPrice: null,
  stopLoss: null, takeProfit: null, openDate: open, closeDate: close30m,
}) === 30);
expect('120 minutes', computeDuration({
  direction: 'LONG', quantity: 1, entryPrice: null, exitPrice: null,
  stopLoss: null, takeProfit: null, openDate: open, closeDate: close2h,
}) === 120);
expect('Missing close → null', computeDuration({
  direction: 'LONG', quantity: 1, entryPrice: null, exitPrice: null,
  stopLoss: null, takeProfit: null, openDate: open, closeDate: null,
}) === null);
expect('Negative → null', computeDuration({
  direction: 'LONG', quantity: 1, entryPrice: null, exitPrice: null,
  stopLoss: null, takeProfit: null, openDate: close2h, closeDate: open,
}) === null);

console.log('\n== computeAll ==');
const all = computeAll({
  direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: 110,
  stopLoss: 95, takeProfit: 115, openDate: open, closeDate: close30m,
});
expect('pnl = 10', all.pnl === 10);
expect('rr = 3', all.riskReward === 3);
expect('duration = 30', all.duration === 30);
expect('isWin = true', all.isWin === true);
expect('isBreakeven = false', all.isBreakeven === false);

const zero = computeAll({
  direction: 'LONG', quantity: 1, entryPrice: 100, exitPrice: 100,
  stopLoss: null, takeProfit: null, openDate: null, closeDate: null,
});
expect('breakeven pnl = 0', zero.pnl === 0);
expect('isWin = false (0 is not a win)', zero.isWin === false);
expect('isBreakeven = true', zero.isBreakeven === true);

console.log('\n== formatDuration ==');
expect('null → —', formatDuration(null) === '—');
expect('< 1m', formatDuration(0) === '< 1m');
expect('45m', formatDuration(45) === '45m');
expect('2h', formatDuration(120) === '2h');
expect('2h 30m', formatDuration(150) === '2h 30m');
expect('1d', formatDuration(24 * 60) === '1d');
expect('2d 3h', formatDuration(2 * 24 * 60 + 3 * 60) === '2d 3h');
expect('3w', formatDuration(3 * 7 * 24 * 60) === '3w');

console.log('\n== formatPrice ==');
expect('null → —', formatPrice(null) === '—');
expect('5 decimals, trailing zeros stripped', formatPrice(1.23456) === '1.23456');
expect('integer', formatPrice(100) === '100');
expect('custom decimals', formatPrice(1.123456789, 3) === '1.123');

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
