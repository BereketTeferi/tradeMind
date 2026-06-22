// =============================================================================
// TradeMind — CSV / MT statement import service
// =============================================================================
// Pure functions to parse broker statements, auto-map columns to Trade fields,
// and detect duplicates against existing trades.
// =============================================================================

// === CSV parsing =============================================================

export interface ParsedCsv {
  headers: string[];
  rows: Array<Record<string, string>>;
}

export function parseCsv(input: string): ParsedCsv {
  const lines = input.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = splitCsvLine(lines[0]!).map((h) => h.trim());
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]!);
    const row: Record<string, string> = {};
    headers.forEach((h, j) => {
      row[h] = (cells[j] ?? '').trim();
    });
    rows.push(row);
  }

  return { headers, rows };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current);
  return result;
}

// === Column mapping =========================================================

export type TradeColumn =
  | 'symbol'
  | 'direction'
  | 'quantity'
  | 'entryPrice'
  | 'exitPrice'
  | 'stopLoss'
  | 'takeProfit'
  | 'openDate'
  | 'closeDate'
  | 'notes'
  | 'pnl';

const COLUMN_ALIASES: Record<TradeColumn, string[]> = {
  symbol: ['symbol', 'pair', 'instrument', 'ticker', 'asset', 'market', 'currency pair'],
  direction: ['direction', 'type', 'action', 'side', 'order type', 'position'],
  quantity: ['quantity', 'qty', 'size', 'volume', 'lots', 'amount', 'units', 'contracts', 'shares'],
  entryPrice: ['entry', 'open price', 'entry price', 'open', 'open rate', 'buy price', 'sell price', 'price in'],
  exitPrice: ['exit', 'close price', 'exit price', 'close', 'close rate', 'price out'],
  stopLoss: ['stop loss', 'sl', 'stop', 'stop price', 's/l'],
  takeProfit: ['take profit', 'tp', 'target', 'profit target', 't/p'],
  openDate: ['open date', 'open time', 'entry date', 'entry time', 'date', 'time', 'opened', 'datetime'],
  closeDate: ['close date', 'close time', 'exit date', 'exit time', 'closed', 'close datetime'],
  notes: ['notes', 'comment', 'comments', 'description', 'memo'],
  pnl: ['pnl', 'p&l', 'profit', 'profit/loss', 'net pnl', 'net profit', 'gain', 'result', 'pl'],
};

/**
 * Auto-map broker column names → Trade fields.
 * Returns a map of TradeColumn → CSV header name (only for matched columns).
 */
export function autoMapColumns(headers: string[]): Partial<Record<TradeColumn, string>> {
  const lower = headers.map((h) => h.toLowerCase().trim());
  const mapping: Partial<Record<TradeColumn, string>> = {};

  for (const [col, aliases] of Object.entries(COLUMN_ALIASES) as [TradeColumn, string[]][]) {
    for (const alias of aliases) {
      const idx = lower.indexOf(alias);
      if (idx >= 0) {
        mapping[col] = headers[idx]!;
        break;
      }
    }
  }
  return mapping;
}

// === Row → Trade conversion =================================================

export interface ConvertedTrade {
  symbol: string;
  direction: 'LONG' | 'SHORT';
  quantity: number;
  entryPrice: number | null;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  openDate: Date | null;
  closeDate: Date | null;
  notes: string | null;
  raw: Record<string, string>;
  valid: boolean;
  errors: string[];
}

export function convertRow(
  row: Record<string, string>,
  mapping: Partial<Record<TradeColumn, string>>,
): ConvertedTrade {
  const errors: string[] = [];

  const get = (col: TradeColumn): string => {
    const header = mapping[col];
    if (!header) return '';
    return row[header] ?? '';
  };

  const symbol = get('symbol').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!symbol) errors.push('Missing symbol');

  const directionRaw = get('direction').toLowerCase();
  let direction: 'LONG' | 'SHORT' = 'LONG';
  if (directionRaw.includes('sell') || directionRaw.includes('short') || directionRaw === 's') {
    direction = 'SHORT';
  } else if (directionRaw.includes('buy') || directionRaw.includes('long') || directionRaw === 'b') {
    direction = 'LONG';
  } else if (directionRaw) {
    errors.push(`Unknown direction: "${directionRaw}"`);
  } else {
    errors.push('Missing direction');
  }

  const parseNum = (s: string): number | null => {
    if (!s) return null;
    const cleaned = s.replace(/[^\d.\-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  };

  const quantity = parseNum(get('quantity')) ?? 1;
  if (quantity <= 0) errors.push('Quantity must be > 0');

  const entryPrice = parseNum(get('entryPrice'));
  const exitPrice = parseNum(get('exitPrice'));
  const stopLoss = parseNum(get('stopLoss'));
  const takeProfit = parseNum(get('takeProfit'));

  const parseDate = (s: string): Date | null => {
    if (!s) return null;
    // Try ISO first
    const iso = new Date(s);
    if (!Number.isNaN(iso.getTime())) return iso;
    // Try common formats
    const m = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (m) {
      const [, mo, d, y, hh = '0', mm = '0', ss = '0'] = m;
      const year = y!.length === 2 ? 2000 + parseInt(y!, 10) : parseInt(y!, 10);
      return new Date(year, parseInt(mo!, 10) - 1, parseInt(d!, 10), parseInt(hh!, 10), parseInt(mm!, 10), parseInt(ss!, 10));
    }
    return null;
  };

  const openDate = parseDate(get('openDate'));
  const closeDate = parseDate(get('closeDate'));
  if (!openDate) errors.push('Missing or invalid open date');

  const notes = get('notes') || null;

  return {
    symbol,
    direction,
    quantity,
    entryPrice,
    exitPrice,
    stopLoss,
    takeProfit,
    openDate,
    closeDate,
    notes,
    raw: row,
    valid: errors.length === 0,
    errors,
  };
}

// === Duplicate detection =====================================================

export interface DuplicateKey {
  symbol: string;
  openDate: Date;
  quantity: number;
}

export function duplicateKey(t: ConvertedTrade): DuplicateKey | null {
  if (!t.openDate) return null;
  return { symbol: t.symbol, openDate: t.openDate, quantity: t.quantity };
}

/**
 * Detect duplicates within the file (same symbol+date+qty).
 */
export function detectInFileDuplicates(trades: ConvertedTrade[]): Set<number> {
  const seen = new Map<string, number>();
  const dups = new Set<number>();
  trades.forEach((t, i) => {
    const key = duplicateKey(t);
    if (!key) return;
    const k = `${key.symbol}|${key.openDate.toISOString()}|${key.quantity}`;
    if (seen.has(k)) {
      dups.add(i);
      dups.add(seen.get(k)!);
    } else {
      seen.set(k, i);
    }
  });
  return dups;
}
