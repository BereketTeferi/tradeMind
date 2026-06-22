// =============================================================================
// TradeMind — Psychology analytics service
// =============================================================================
// Specialised analytics for psychology-related fields. Detects "psychology"
// fields by name/key heuristics, computes discipline score, and produces
// heatmap data (emotion × confidence → average P&L).
// =============================================================================

import type { TradeWithValue } from './analytics';

// === Field detection ========================================================

const PSYCHOLOGY_KEYWORDS = [
  'emotion',
  'mood',
  'feeling',
  'confidence',
  'confident',
  'conviction',
  'stress',
  'calm',
  'focus',
  'discipline',
  'disciplined',
  'plan',
  'followed',
  'follow',
  'fomo',
  'revenge',
  'tilt',
  'patience',
  'patience',
  'mindset',
];

export function isPsychologyField(name: string, key: string): boolean {
  const n = `${name} ${key}`.toLowerCase();
  return PSYCHOLOGY_KEYWORDS.some((kw) => n.includes(kw));
}

export interface PsychologyFields {
  emotionField?: { id: string; key: string; name: string; type: string };
  confidenceField?: { id: string; key: string; name: string; type: string };
  disciplineField?: { id: string; key: string; name: string; type: string };
  stressField?: { id: string; key: string; name: string; type: string };
  // Any other psychology-tagged fields
  other: Array<{ id: string; key: string; name: string; type: string }>;
}

/**
 * Inspect user fields and surface the psychology ones. Uses heuristics on
 * field name + key. Fields can be boolean (e.g. followedPlan) or rating (1-5)
 * or select (emotion) — we don't care about the type, only the role.
 */
export function detectPsychologyFields(
  fields: Array<{ id: string; key: string; name: string; type: string }>,
): PsychologyFields {
  const out: PsychologyFields = { other: [] };

  for (const f of fields) {
    const k = f.key.toLowerCase();
    const n = f.name.toLowerCase();

    if (
      k.includes('emotion') || n.includes('emotion') ||
      k.includes('mood') || n.includes('mood')
    ) {
      out.emotionField = f;
    } else if (
      k.includes('confidence') || n.includes('confidence') ||
      k.includes('conviction') || n.includes('conviction')
    ) {
      out.confidenceField = f;
    } else if (
      k.includes('plan') || n.includes('plan') ||
      k.includes('discipline') || n.includes('discipline') ||
      k.includes('follow') || n.includes('follow')
    ) {
      out.disciplineField = f;
    } else if (
      k.includes('stress') || n.includes('stress')
    ) {
      out.stressField = f;
    } else if (isPsychologyField(f.name, f.key)) {
      out.other.push(f);
    }
  }

  return out;
}

// === Templates ===============================================================

export interface PsychologyTemplate {
  id: string;
  name: string;
  description: string;
  fields: Array<{
    name: string;
    key: string;
    type: 'SELECT' | 'RATING' | 'BOOLEAN';
    required: boolean;
    options?: Array<{ label: string; value: string }>;
  }>;
}

export const PSYCHOLOGY_TEMPLATES: PsychologyTemplate[] = [
  {
    id: 'starter',
    name: 'Psychology starter pack',
    description: 'Emotion + Confidence + Followed Plan — the minimum useful set.',
    fields: [
      {
        name: 'Emotion',
        key: 'emotion',
        type: 'SELECT',
        required: true,
        options: [
          { label: 'Calm', value: 'calm' },
          { label: 'Confident', value: 'confident' },
          { label: 'Anxious', value: 'anxious' },
          { label: 'Greedy', value: 'greedy' },
          { label: 'Fearful', value: 'fearful' },
          { label: 'FOMO', value: 'fomo' },
        ],
      },
      {
        name: 'Confidence',
        key: 'confidence',
        type: 'RATING',
        required: true,
      },
      {
        name: 'Followed Plan',
        key: 'followed_plan',
        type: 'BOOLEAN',
        required: false,
      },
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced psychology',
    description: 'Full pack: emotion + confidence + stress + discipline + patience.',
    fields: [
      {
        name: 'Emotion',
        key: 'emotion',
        type: 'SELECT',
        required: true,
        options: [
          { label: 'Calm', value: 'calm' },
          { label: 'Confident', value: 'confident' },
          { label: 'Anxious', value: 'anxious' },
          { label: 'Greedy', value: 'greedy' },
          { label: 'Fearful', value: 'fearful' },
          { label: 'FOMO', value: 'fomo' },
          { label: 'Revenge', value: 'revenge' },
          { label: 'Tilted', value: 'tilted' },
        ],
      },
      {
        name: 'Confidence',
        key: 'confidence',
        type: 'RATING',
        required: true,
      },
      {
        name: 'Stress Level',
        key: 'stress_level',
        type: 'RATING',
        required: false,
      },
      {
        name: 'Followed Plan',
        key: 'followed_plan',
        type: 'BOOLEAN',
        required: false,
      },
      {
        name: 'Patience',
        key: 'patience',
        type: 'RATING',
        required: false,
      },
    ],
  },
];

// === Discipline score =======================================================

export interface DisciplineScore {
  /** 0..1 — fraction of trades where discipline field is truthy. */
  score: number;
  totalTrades: number;
  followedTrades: number;
  /** P&L difference: avg P&L when following vs avg P&L when not. */
  avgPnlFollowed: number;
  avgPnlNotFollowed: number;
}

export function computeDisciplineScore(
  trades: TradeWithValue[],
  disciplineFieldKey: string,
): DisciplineScore {
  let total = 0;
  let followed = 0;
  let sumFollowed = 0;
  let sumNotFollowed = 0;
  let countFollowed = 0;
  let countNotFollowed = 0;

  for (const t of trades) {
    const v = t.customValues[disciplineFieldKey];
    if (v == null) continue;
    total++;
    const isFollowed = v === true || (typeof v === 'string' && /^(yes|true|1|y)$/i.test(v));
    if (isFollowed) {
      followed++;
      if (t.pnl != null) {
        sumFollowed += t.pnl;
        countFollowed++;
      }
    } else if (t.pnl != null) {
      sumNotFollowed += t.pnl;
      countNotFollowed++;
    }
  }

  return {
    score: total > 0 ? followed / total : 0,
    totalTrades: total,
    followedTrades: followed,
    avgPnlFollowed: countFollowed > 0 ? sumFollowed / countFollowed : 0,
    avgPnlNotFollowed: countNotFollowed > 0 ? sumNotFollowed / countNotFollowed : 0,
  };
}

// === Heatmap data ===========================================================

export interface HeatmapCell {
  x: string;        // emotion value
  y: number | string; // confidence value
  value: number;    // avg P&L or count
  count: number;    // # of trades in this cell
}

export interface HeatmapData {
  xLabels: string[];   // sorted emotion values
  yLabels: Array<number | string>; // sorted confidence values
  cells: HeatmapCell[];
  metric: 'avgPnl' | 'count' | 'winRate';
}

export function computeEmotionConfidenceHeatmap(
  trades: TradeWithValue[],
  emotionFieldKey: string,
  confidenceFieldKey: string,
  metric: 'avgPnl' | 'count' | 'winRate' = 'avgPnl',
): HeatmapData {
  // Bucket: x (emotion) × y (confidence) → list of PnLs
  const buckets = new Map<string, number[]>();

  const xLabels = new Set<string>();
  const yLabels = new Set<number | string>();

  for (const t of trades) {
    const emotion = t.customValues[emotionFieldKey];
    const confidence = t.customValues[confidenceFieldKey];
    if (emotion == null || confidence == null) continue;
    const x = String(emotion);
    const y = typeof confidence === 'number' ? confidence : String(confidence);
    const key = `${x}|${y}`;
    const arr = buckets.get(key) ?? [];
    if (t.pnl != null) arr.push(t.pnl);
    buckets.set(key, arr);
    xLabels.add(x);
    yLabels.add(y);
  }

  const sortedX = Array.from(xLabels).sort();
  const sortedY = Array.from(yLabels).sort((a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b));
  });

  const cells: HeatmapCell[] = [];
  for (const x of sortedX) {
    for (const y of sortedY) {
      const arr = buckets.get(`${x}|${y}`) ?? [];
      let value = 0;
      if (arr.length > 0) {
        if (metric === 'avgPnl') value = arr.reduce((s, v) => s + v, 0) / arr.length;
        else if (metric === 'count') value = arr.length;
        else value = arr.filter((v) => v > 0).length / arr.length;
      }
      cells.push({ x, y, value, count: arr.length });
    }
  }

  return { xLabels: sortedX, yLabels: sortedY, cells, metric };
}

// === Confidence correlation (avg P&L by confidence rating) ==================

export interface ConfidenceBucket {
  confidence: number;
  tradeCount: number;
  winRate: number;
  avgPnl: number;
  totalPnl: number;
}

export function computeConfidenceCorrelation(
  trades: TradeWithValue[],
  confidenceFieldKey: string,
): ConfidenceBucket[] {
  const buckets = new Map<number, { pnls: number[] }>();
  for (const t of trades) {
    const c = t.customValues[confidenceFieldKey];
    if (typeof c !== 'number') continue;
    const cur = buckets.get(c) ?? { pnls: [] };
    if (t.pnl != null) cur.pnls.push(t.pnl);
    buckets.set(c, cur);
  }

  const sorted = Array.from(buckets.entries())
    .sort(([a], [b]) => a - b)
    .map(([confidence, { pnls }]) => {
      const totalPnl = pnls.reduce((s, v) => s + v, 0);
      const wins = pnls.filter((v) => v > 0).length;
      return {
        confidence,
        tradeCount: pnls.length,
        winRate: pnls.length > 0 ? wins / pnls.length : 0,
        avgPnl: pnls.length > 0 ? totalPnl / pnls.length : 0,
        totalPnl,
      };
    });

  return sorted;
}
