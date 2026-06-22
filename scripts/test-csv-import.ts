// Smoke-test for CSV import service.
// Run with: npx tsx scripts/test-csv-import.ts

import {
  parseCsv,
  autoMapColumns,
  convertRow,
  detectInFileDuplicates,
} from '../src/lib/services/csv-import';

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

// === parseCsv ===============================================================

console.log('\n== parseCsv ==');

const simple = `Symbol,Direction,Quantity,Entry,Exit,Open Date,Close Date
EURUSD,LONG,1,1.0850,1.0890,2026-01-15 10:00,2026-01-15 14:00
GBPJPY,SHORT,0.5,1.2700,1.2650,2026-01-16 09:00,2026-01-16 12:00`;

const parsed = parseCsv(simple);
expect('7 headers', parsed.headers.length === 7);
expect('2 rows', parsed.rows.length === 2);
expect('first row has Symbol', parsed.rows[0]!.Symbol === 'EURUSD');
expect('first row has Direction', parsed.rows[0]!.Direction === 'LONG');

// Quoted values with commas
const quoted = `Name,Note,Price
"Smith, John","Hello, world",100`;
const quotedParsed = parseCsv(quoted);
expect('Quoted comma in Name', quotedParsed.rows[0]!.Name === 'Smith, John');
expect('Quoted comma in Note', quotedParsed.rows[0]!.Note === 'Hello, world');

const empty = parseCsv('');
expect('empty → no headers', empty.headers.length === 0);
expect('empty → no rows', empty.rows.length === 0);

// === autoMapColumns =========================================================

console.log('\n== autoMapColumns ==');

const brokerHeaders = ['Ticket', 'Symbol', 'Type', 'Volume', 'Open Price', 'Close Price', 'Open Time', 'Close Time', 'Profit'];
const mapping = autoMapColumns(brokerHeaders);
expect('Symbol → Symbol', mapping.symbol === 'Symbol');
expect('Direction → Type', mapping.direction === 'Type');
expect('Quantity → Volume', mapping.quantity === 'Volume');
expect('Entry → Open Price', mapping.entryPrice === 'Open Price');
expect('Exit → Close Price', mapping.exitPrice === 'Close Price');
expect('Open → Open Time', mapping.openDate === 'Open Time');
expect('Close → Close Time', mapping.closeDate === 'Close Time');
expect('P&L → Profit', mapping.pnl === 'Profit');

const altHeaders = ['Pair', 'Side', 'Lots', 'Entry', 'Exit', 'SL', 'TP', 'Opened', 'Closed', 'PnL'];
const altMapping = autoMapColumns(altHeaders);
expect('Pair → symbol', altMapping.symbol === 'Pair');
expect('Side → direction', altMapping.direction === 'Side');
expect('Lots → quantity', altMapping.quantity === 'Lots');
expect('SL → stopLoss', altMapping.stopLoss === 'SL');
expect('TP → takeProfit', altMapping.takeProfit === 'TP');
expect('Opened → openDate', altMapping.openDate === 'Opened');
expect('PnL → pnl', altMapping.pnl === 'PnL');

// === convertRow =============================================================

console.log('\n== convertRow ==');

// Use the parsed headers for auto-mapping
const simpleMapping = autoMapColumns(parsed.headers);

const converted = convertRow(parsed.rows[0]!, simpleMapping);
expect('Symbol = EURUSD', converted.symbol === 'EURUSD');
expect('Direction = LONG', converted.direction === 'LONG');
expect('Quantity = 1', converted.quantity === 1);
expect('Entry = 1.085', Math.abs(converted.entryPrice! - 1.085) < 0.001);
expect('Exit = 1.089', Math.abs(converted.exitPrice! - 1.089) < 0.001);
expect('valid', converted.valid);
expect('no errors', converted.errors.length === 0);

const invalid = convertRow(
  { Symbol: '', Type: 'weird', Volume: '0', 'Open Time': '' },
  mapping,
);
expect('invalid (empty symbol, weird direction, zero qty)', !invalid.valid);
expect('has errors', invalid.errors.length > 0);

// Date formats
const isoConverted = convertRow(
  { ...parsed.rows[0]!, 'Open Time': '2026-02-01T09:30:00Z' },
  { ...mapping, openDate: 'Open Time' },
);
expect('ISO date parses', isoConverted.openDate instanceof Date);

const slashConverted = convertRow(
  { ...parsed.rows[0]!, 'Open Time': '01/15/2026 10:30' },
  { ...mapping, openDate: 'Open Time' },
);
expect('Slash date parses', slashConverted.openDate instanceof Date);

// === detectInFileDuplicates ================================================

console.log('\n== detectInFileDuplicates ==');

const trades = [
  { symbol: 'EURUSD', direction: 'LONG' as const, quantity: 1, entryPrice: 1.085, exitPrice: 1.09, stopLoss: null, takeProfit: null, openDate: new Date('2026-01-15'), closeDate: null, notes: null, raw: {}, valid: true, errors: [] },
  { symbol: 'EURUSD', direction: 'LONG' as const, quantity: 1, entryPrice: 1.086, exitPrice: 1.09, stopLoss: null, takeProfit: null, openDate: new Date('2026-01-15'), closeDate: null, notes: null, raw: {}, valid: true, errors: [] }, // DUPE
  { symbol: 'GBPJPY', direction: 'SHORT' as const, quantity: 1, entryPrice: 1.27, exitPrice: 1.265, stopLoss: null, takeProfit: null, openDate: new Date('2026-01-16'), closeDate: null, notes: null, raw: {}, valid: true, errors: [] },
  { symbol: 'EURUSD', direction: 'LONG' as const, quantity: 2, entryPrice: 1.085, exitPrice: 1.09, stopLoss: null, takeProfit: null, openDate: new Date('2026-01-15'), closeDate: null, notes: null, raw: {}, valid: true, errors: [] }, // different qty = not dupe
];

const dupes = detectInFileDuplicates(trades);
expect('detects 2 duplicate rows', dupes.size === 2);
expect('index 0 marked dupe', dupes.has(0));
expect('index 1 marked dupe', dupes.has(1));
expect('index 2 not dupe', !dupes.has(2));
expect('index 3 not dupe (different qty)', !dupes.has(3));

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
