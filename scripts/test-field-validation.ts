// Quick smoke-test for the field validation engine.
// Run with: npx tsx scripts/test-field-validation.ts
// (No DB needed.)

import {
  validateFieldValue,
  validateAllValues,
  fieldKeyFromName,
  FIELD_TYPE_META,
} from '../src/lib/field-types';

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

console.log('\n== fieldKeyFromName ==');
expect('"Setup" → "setup"', fieldKeyFromName('Setup') === 'setup');
expect('"Risk Reward" → "risk_reward"', fieldKeyFromName('Risk Reward') === 'risk_reward');
expect('"  Confluence #1 " → "confluence_1"', fieldKeyFromName('  Confluence #1 ') === 'confluence_1');
expect('"123 ABC" starts with digit → prefixed', fieldKeyFromName('123 ABC').startsWith('f_'));

console.log('\n== TEXT ==');
const text = { type: 'TEXT' as const, required: false, validation: { maxLength: 5 }, options: [] };
expect('empty optional ok', validateFieldValue(text, '').valid);
expect('"hello" ok', validateFieldValue(text, 'hello').valid);
expect('"hello world" fails (too long)', !validateFieldValue(text, 'hello world').valid);
expect('required empty fails', !validateFieldValue({ ...text, required: true }, '').valid);

console.log('\n== NUMBER ==');
const num = { type: 'NUMBER' as const, required: true, validation: { min: 0, max: 100 }, options: [] };
expect('50 ok', validateFieldValue(num, 50).valid);
expect('-1 fails', !validateFieldValue(num, -1).valid);
expect('150 fails', !validateFieldValue(num, 150).valid);
expect('"not-a-number" fails', !validateFieldValue(num, 'not-a-number').valid);
expect('"50" coerces to 50', validateFieldValue(num, '50').valid);

console.log('\n== SELECT ==');
const sel = {
  type: 'SELECT' as const,
  required: true,
  validation: null,
  options: [{ value: 'a' }, { value: 'b' }],
};
expect('"a" ok', validateFieldValue(sel, 'a').valid);
expect('"c" fails', !validateFieldValue(sel, 'c').valid);

console.log('\n== MULTI_SELECT ==');
const ms = {
  type: 'MULTI_SELECT' as const,
  required: false,
  validation: null,
  options: [{ value: 'x' }, { value: 'y' }],
};
expect('["x"] ok', validateFieldValue(ms, ['x']).valid);
expect('["x","y"] ok', validateFieldValue(ms, ['x', 'y']).valid);
expect('["x","z"] fails', !validateFieldValue(ms, ['x', 'z']).valid);
expect('[] empty optional ok', validateFieldValue(ms, []).valid);
expect('[] empty required fails', !validateFieldValue({ ...ms, required: true }, []).valid);

console.log('\n== DATE ==');
const date = { type: 'DATE' as const, required: true, validation: null, options: [] };
expect('Date ok', validateFieldValue(date, new Date()).valid);
expect('ISO string ok', validateFieldValue(date, '2026-01-15').valid);
expect('"not-a-date" fails', !validateFieldValue(date, 'not-a-date').valid);

console.log('\n== BOOLEAN ==');
const bool = { type: 'BOOLEAN' as const, required: true, validation: null, options: [] };
expect('true ok', validateFieldValue(bool, true).valid);
expect('false ok', validateFieldValue(bool, false).valid);
expect('"yes" fails', !validateFieldValue(bool, 'yes').valid);

console.log('\n== RATING ==');
const rat = { type: 'RATING' as const, required: true, validation: { min: 1, max: 5 }, options: [] };
expect('3 ok', validateFieldValue(rat, 3).valid);
expect('0 fails', !validateFieldValue(rat, 0).valid);
expect('6 fails', !validateFieldValue(rat, 6).valid);
expect('3.5 fails (not integer)', !validateFieldValue(rat, 3.5).valid);

console.log('\n== validateAllValues ==');
const all = validateAllValues(
  [
    { key: 'name', ...text, required: true },
    { key: 'rr', ...num },
  ],
  { rr: 2.5 },
);
expect('reports missing required', !all.valid && !!all.errors.name);
expect('valid rr passes', !all.errors.rr);

console.log('\n== FIELD_TYPE_META sanity ==');
expect('has 7 types', Object.keys(FIELD_TYPE_META).length === 7);
expect('SELECT has options', FIELD_TYPE_META.SELECT.hasOptions);
expect('TEXT does not', !FIELD_TYPE_META.TEXT.hasOptions);

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
