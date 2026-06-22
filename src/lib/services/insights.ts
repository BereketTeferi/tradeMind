// =============================================================================
// TradeMind — AI Insights Engine (template-based, no LLM)
// =============================================================================
// Generates actionable, data-driven insights from the user's actual trades
// and analytics. NO HALLUCINATION: every insight is grounded in a real
// computed statistic with a sample size.
// =============================================================================

import { formatCurrency } from '@/lib/utils';
import {
  aggregateByFieldValue,
  aggregateBySymbol,
  type TradeWithValue,
} from './analytics';
import {
  computeDashboardKpis,
  computeCurrentStreak,
} from './dashboard';
import {
  computeDisciplineScore,
  computeConfidenceCorrelation,
} from './psychology';
import type { FieldValueBreakdown } from './analytics';

export type InsightTone = 'positive' | 'warning' | 'opportunity' | 'neutral';
export type InsightCategory =
  | 'setup'
  | 'symbol'
  | 'timing'
  | 'discipline'
  | 'risk'
  | 'psychology'
  | 'streak'
  | 'overview';

export interface Insight {
  id: string;
  category: InsightCategory;
  tone: InsightTone;
  title: string;
  description: string;
  /** The numeric underpinning (sample size, effect size). */
  evidence: string;
  /** 0..1 — confidence based on sample size. */
  confidence: number;
  /** Suggested action. */
  action?: string;
}

export type ReportScope = 'daily' | 'weekly' | 'monthly' | 'all';

export interface InsightReport {
  scope: ReportScope;
  generatedAt: Date;
  windowStart: Date | null;
  windowEnd: Date | null;
  tradeCount: number;
  insights: Insight[];
  /** Top-line metrics for the report header. */
  summary: {
    netPnl: number;
    winRate: number;
    tradeCount: number;
    bestSetup: string | null;
    worstSetup: string | null;
  };
}

const MIN_SAMPLE = 5; // below this, don't surface as an insight

// === Helpers =================================================================

function tradesInWindow(trades: TradeWithValue[], window: { from: Date | null; to: Date | null }) {
  return trades.filter((t) => {
    if (window.from && t.openDate < window.from) return false;
    if (window.to && t.openDate > window.to) return false;
    return true;
  });
}

function windowForScope(scope: ReportScope): { from: Date | null; to: Date | null } {
  const now = new Date();
  if (scope === 'all') return { from: null, to: null };
  if (scope === 'daily') {
    const from = new Date(now);
    from.setDate(now.getDate() - 1);
    return { from, to: now };
  }
  if (scope === 'weekly') {
    const from = new Date(now);
    from.setDate(now.getDate() - 7);
    return { from, to: now };
  }
  if (scope === 'monthly') {
    const from = new Date(now);
    from.setMonth(now.getMonth() - 1);
    return { from, to: now };
  }
  return { from: null, to: null };
}

function confidenceFor(n: number, recommended: number): number {
  if (n < MIN_SAMPLE) return 0;
  // Saturates around 2x recommended sample
  return Math.min(1, n / (recommended * 2));
}

// === Generators =============================================================

function setupInsights(trades: TradeWithValue[], fieldLookup: Record<string, { name: string; key: string }>): Insight[] {
  const out: Insight[] = [];
  // Look at all SELECT-type fields and find ones named like "setup", "strategy", "tag"
  // For simplicity, use any field with name containing "setup" or "tag"
  for (const [key, field] of Object.entries(fieldLookup)) {
    if (!/setup|strategy|tag/i.test(field.name)) continue;
    const breakdown = aggregateByFieldValue(trades, key);
    if (breakdown.length === 0) continue;

    const sorted = [...breakdown].sort((a, b) => (b.netPnl ?? 0) - (a.netPnl ?? 0));
    const best = sorted[0]!;
    const worst = sorted[sorted.length - 1]!;

    if (best.tradeCount >= MIN_SAMPLE && best.netPnl > 0) {
      out.push({
        id: `setup-best-${key}`,
        category: 'setup',
        tone: 'positive',
        title: `Your best setup: ${best.label}`,
        description: `${best.label} trades averaged ${formatCurrency(best.avgPnl)} with a ${(best.winRate * 100).toFixed(0)}% win rate. That's your strongest performer.`,
        evidence: `${best.tradeCount} trades · ${formatCurrency(best.netPnl)} net`,
        confidence: confidenceFor(best.tradeCount, 10),
        action: `Lean into ${best.label} when conditions are right.`,
      });
    }

    if (worst !== best && worst.tradeCount >= MIN_SAMPLE && worst.netPnl < 0) {
      out.push({
        id: `setup-worst-${key}`,
        category: 'setup',
        tone: 'warning',
        title: `${worst.label} is bleeding P&L`,
        description: `Your ${worst.label} trades averaged ${formatCurrency(worst.avgPnl)} across ${worst.tradeCount} trades. Consider tightening your entry criteria or pausing this setup.`,
        evidence: `${worst.tradeCount} trades · ${formatCurrency(worst.netPnl)} net · ${(worst.winRate * 100).toFixed(0)}% win`,
        confidence: confidenceFor(worst.tradeCount, 10),
        action: `Review your ${worst.label} entries — are your A+ setups slipping through?`,
      });
    }
  }
  return out;
}

function symbolInsights(trades: TradeWithValue[]): Insight[] {
  const out: Insight[] = [];
  const bySymbol = aggregateBySymbol(trades);
  if (bySymbol.length === 0) return out;

  const sorted = [...bySymbol].sort((a, b) => (b.netPnl ?? 0) - (a.netPnl ?? 0));
  const best = sorted[0]!;
  const worst = sorted[sorted.length - 1]!;

  if (best.tradeCount >= MIN_SAMPLE && best.netPnl > 0) {
    out.push({
      id: `symbol-best-${best.symbol}`,
      category: 'symbol',
      tone: 'positive',
      title: `${best.symbol} is your most profitable symbol`,
      description: `${best.symbol} delivered ${formatCurrency(best.netPnl)} across ${best.tradeCount} trades with a ${(best.winRate * 100).toFixed(0)}% win rate.`,
      evidence: `${best.tradeCount} trades · ${formatCurrency(best.netPnl)} net`,
      confidence: confidenceFor(best.tradeCount, 10),
      action: 'Specialize further on this symbol — edge often compounds with focus.',
    });
  }

  if (worst !== best && worst.tradeCount >= MIN_SAMPLE && worst.netPnl < 0) {
    out.push({
      id: `symbol-worst-${worst.symbol}`,
      category: 'symbol',
      tone: 'warning',
      title: `${worst.symbol} is costing you money`,
      description: `${worst.symbol} trades netted ${formatCurrency(worst.netPnl)} across ${worst.tradeCount} trades with only a ${(worst.winRate * 100).toFixed(0)}% win rate.`,
      evidence: `${worst.tradeCount} trades · ${formatCurrency(worst.netPnl)} net`,
      confidence: confidenceFor(worst.tradeCount, 10),
      action: 'Either find a real edge here or stop trading it.',
    });
  }

  return out;
}

function disciplineInsights(trades: TradeWithValue[], fieldLookup: Record<string, { name: string; key: string }>): Insight[] {
  const out: Insight[] = [];
  for (const [key, field] of Object.entries(fieldLookup)) {
    if (!/plan|discipline|follow/i.test(field.name)) continue;
    const score = computeDisciplineScore(trades, key);
    if (score.totalTrades < MIN_SAMPLE) continue;

    const diff = score.avgPnlFollowed - score.avgPnlNotFollowed;

    if (diff > 0 && score.score >= 0.5) {
      out.push({
        id: `discipline-positive-${key}`,
        category: 'discipline',
        tone: 'positive',
        title: `Discipline pays off`,
        description: `When you follow your ${field.name.toLowerCase()}, your avg P&L is ${formatCurrency(score.avgPnlFollowed)}. When you don't, it's ${formatCurrency(score.avgPnlNotFollowed)}. That's a ${formatCurrency(diff)} per-trade edge just from sticking to the plan.`,
        evidence: `${score.totalTrades} trades · ${(score.score * 100).toFixed(0)}% adherence`,
        confidence: confidenceFor(score.totalTrades, 15),
        action: 'Keep doing what you\'re doing — your process is working.',
      });
    } else if (diff < 0) {
      out.push({
        id: `discipline-warning-${key}`,
        category: 'discipline',
        tone: 'warning',
        title: `Following your plan isn't helping yet`,
        description: `Interestingly, trades where you did NOT follow your ${field.name.toLowerCase()} performed better (${formatCurrency(score.avgPnlNotFollowed)} avg) than trades where you did (${formatCurrency(score.avgPnlFollowed)} avg). Your plan criteria may need refinement.`,
        evidence: `${score.totalTrades} trades`,
        confidence: confidenceFor(score.totalTrades, 15),
        action: 'Audit your plan rules — are they aligned with what actually works?',
      });
    } else {
      out.push({
        id: `discipline-low-${key}`,
        category: 'discipline',
        tone: 'opportunity',
        title: `Low adherence to your ${field.name.toLowerCase()}`,
        description: `Only ${(score.score * 100).toFixed(0)}% of your trades followed your ${field.name.toLowerCase()} (${score.followedTrades} of ${score.totalTrades}). Building discipline here is the highest-leverage change you can make.`,
        evidence: `${score.totalTrades} trades · ${(score.score * 100).toFixed(0)}% adherence`,
        confidence: confidenceFor(score.totalTrades, 10),
        action: 'Set a hard rule: next trade must follow your plan. No exceptions.',
      });
    }
  }
  return out;
}

function confidenceInsights(trades: TradeWithValue[], fieldLookup: Record<string, { name: string; key: string }>): Insight[] {
  const out: Insight[] = [];
  for (const [key, field] of Object.entries(fieldLookup)) {
    if (!/confidence|conviction/i.test(field.name)) continue;
    const corr = computeConfidenceCorrelation(trades, key);
    if (corr.length < 2) continue;
    const total = corr.reduce((s, b) => s + b.tradeCount, 0);
    if (total < MIN_SAMPLE) continue;

    const top = corr.reduce((a, b) => (b.avgPnl > a.avgPnl ? b : a));
    const bottom = corr.reduce((a, b) => (b.avgPnl < a.avgPnl ? b : a));

    // Check correlation direction (simplified)
    const sorted = [...corr].sort((a, b) => a.confidence - b.confidence);
    let totalPnlSum = 0;
    let totalWeight = 0;
    for (const b of sorted) {
      totalPnlSum += b.avgPnl * b.confidence;
      totalWeight += b.confidence;
    }
    const weightedAvg = totalWeight > 0 ? totalPnlSum / totalWeight : 0;

    if (top.confidence !== bottom.confidence && top.avgPnl > bottom.avgPnl) {
      out.push({
        id: `confidence-correlation-${key}`,
        category: 'psychology',
        tone: 'positive',
        title: `Higher confidence correlates with profit`,
        description: `Trades rated ${top.confidence}/5 ${field.name.toLowerCase()} averaged ${formatCurrency(top.avgPnl)}, while ${bottom.confidence}/5 trades averaged ${formatCurrency(bottom.avgPnl)}. Trusting your conviction pays.`,
        evidence: `${total} trades across ${corr.length} confidence levels`,
        confidence: confidenceFor(total, 15),
        action: 'Honor your high-conviction setups — pass on low-confidence noise.',
      });
    } else if (top.avgPnl < bottom.avgPnl) {
      out.push({
        id: `confidence-inverse-${key}`,
        category: 'psychology',
        tone: 'warning',
        title: `Counter-intuitive: lower confidence wins more`,
        description: `Your ${bottom.confidence}/5 ${field.name.toLowerCase()} trades performed better (${formatCurrency(bottom.avgPnl)}) than your ${top.confidence}/5 trades (${formatCurrency(top.avgPnl)}). This often indicates overconfidence on marginal setups.`,
        evidence: `${total} trades`,
        confidence: confidenceFor(total, 15),
        action: 'Question your high-confidence calls — what makes them feel "sure"?',
      });
    }
  }
  return out;
}

function streakInsights(trades: TradeWithValue[]): Insight[] {
  const out: Insight[] = [];
  const closed = trades.filter((t) => t.pnl != null);
  if (closed.length < MIN_SAMPLE) return out;

  const streak = computeCurrentStreak(closed);
  if (streak.type === 'win' && streak.count >= 3) {
    out.push({
      id: 'streak-hot',
      category: 'streak',
      tone: 'positive',
      title: `You're on a ${streak.count}-trade win streak 🔥`,
      description: `Your last ${streak.count} closed trades were all winners. Stay disciplined — don't expand size or chase setups outside your plan.`,
      evidence: `${streak.count} consecutive wins`,
      confidence: 1,
      action: 'Protect the streak: stick to your A+ setups only.',
    });
  } else if (streak.type === 'loss' && streak.count >= 3) {
    out.push({
      id: 'streak-cold',
      category: 'streak',
      tone: 'warning',
      title: `${streak.count}-trade loss streak — consider stepping back`,
      description: `Your last ${streak.count} closed trades were all losers. Tilt is real. Consider reducing size by 50% or taking a break until tomorrow.`,
      evidence: `${streak.count} consecutive losses`,
      confidence: 1,
      action: 'Reduce size, review your last few setups for common mistakes.',
    });
  }
  return out;
}

function riskInsights(trades: TradeWithValue[]): Insight[] {
  const out: Insight[] = [];
  const closed = trades.filter((t) => t.pnl != null);
  if (closed.length < MIN_SAMPLE) return out;

  const rrValues = closed
    .map((t) => t.riskReward)
    .filter((v): v is number => v != null && Number.isFinite(v));
  if (rrValues.length < MIN_SAMPLE) return out;
  const avgRR = rrValues.reduce((s, v) => s + v, 0) / rrValues.length;

  if (avgRR < 1.5) {
    out.push({
      id: 'risk-low-rr',
      category: 'risk',
      tone: 'warning',
      title: `Your avg R:R is ${avgRR.toFixed(2)} — below the 2.0 target`,
      description: `Across ${rrValues.length} trades with stop & target set, your avg risk:reward is ${avgRR.toFixed(2)}. To grow an account sustainably, aim for 2.0+. Otherwise you'll need a high win rate just to break even.`,
      evidence: `${rrValues.length} trades`,
      confidence: confidenceFor(rrValues.length, 15),
      action: 'Audit your stops: are they too tight? Or are you cutting winners early?',
    });
  } else if (avgRR >= 2.5) {
    out.push({
      id: 'risk-good-rr',
      category: 'risk',
      tone: 'positive',
      title: `Strong risk:reward at ${avgRR.toFixed(2)}`,
      description: `Your avg R:R of ${avgRR.toFixed(2)} means you can be wrong ~${Math.floor(avgRR)}x more often than you're right and still break even. That's a robust edge.`,
      evidence: `${rrValues.length} trades`,
      confidence: confidenceFor(rrValues.length, 15),
      action: 'Keep your targets — but make sure entries match your plan.',
    });
  }

  return out;
}

function overviewInsight(trades: TradeWithValue[]): Insight[] {
  const out: Insight[] = [];
  const kpis = computeDashboardKpis(trades.map((t) => ({
    openDate: t.openDate,
    pnl: t.pnl,
    riskReward: t.riskReward,
    direction: t.direction,
  })));
  if (kpis.closedTrades < MIN_SAMPLE) return out;

  if (kpis.netProfit > 0 && kpis.winRate >= 0.5) {
    out.push({
      id: 'overview-profitable',
      category: 'overview',
      tone: 'positive',
      title: `Profitable month: +${formatCurrency(kpis.netProfit)}`,
      description: `You're net positive with a ${(kpis.winRate * 100).toFixed(0)}% win rate across ${kpis.closedTrades} closed trades. Profit factor is ${kpis.profitFactor === Infinity ? '∞' : kpis.profitFactor.toFixed(2)}.`,
      evidence: `${kpis.closedTrades} closed trades`,
      confidence: 1,
      action: 'Stay the course — keep journaling every trade.',
    });
  } else if (kpis.netProfit < 0) {
    out.push({
      id: 'overview-drawdown',
      category: 'overview',
      tone: 'warning',
      title: `In drawdown: ${formatCurrency(kpis.netProfit)}`,
      description: `Your recent ${kpis.closedTrades} trades are net ${formatCurrency(kpis.netProfit)}. Win rate is ${(kpis.winRate * 100).toFixed(0)}%. Don't try to make it back in one trade — that's how accounts blow.`,
      evidence: `${kpis.closedTrades} closed trades`,
      confidence: 1,
      action: 'Halve your position size until you\'re net positive for the week.',
    });
  }

  return out;
}

// === Main entry point =======================================================

export function generateInsights(
  allTrades: TradeWithValue[],
  userFields: Array<{ id: string; key: string; name: string; type: string }>,
  scope: ReportScope = 'weekly',
): InsightReport {
  const window = windowForScope(scope);
  const trades = tradesInWindow(allTrades, window);

  const fieldLookup = Object.fromEntries(
    userFields.map((f) => [f.key, { name: f.name, key: f.key }]),
  );

  const insights: Insight[] = [
    ...overviewInsight(trades),
    ...setupInsights(trades, fieldLookup),
    ...symbolInsights(trades),
    ...disciplineInsights(trades, fieldLookup),
    ...confidenceInsights(trades, fieldLookup),
    ...streakInsights(trades),
    ...riskInsights(trades),
  ];

  // Sort by confidence DESC, then by tone priority
  const tonePriority: Record<InsightTone, number> = {
    warning: 0,
    opportunity: 1,
    positive: 2,
    neutral: 3,
  };
  insights.sort((a, b) => {
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    return tonePriority[a.tone] - tonePriority[b.tone];
  });

  const kpis = computeDashboardKpis(
    trades.map((t) => ({
      openDate: t.openDate,
      pnl: t.pnl,
      riskReward: t.riskReward,
      direction: t.direction,
    })),
  );

  // Find best/worst setup (top one)
  let bestSetup: string | null = null;
  let worstSetup: string | null = null;
  for (const [key, field] of Object.entries(fieldLookup)) {
    if (!/setup|strategy|tag/i.test(field.name)) continue;
    const breakdown = aggregateByFieldValue(trades, key);
    if (breakdown.length === 0) continue;
    const sorted = [...breakdown].sort((a, b) => (b.netPnl ?? 0) - (a.netPnl ?? 0));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (first && first.tradeCount >= MIN_SAMPLE) bestSetup = String(first.label);
    if (last && last.tradeCount >= MIN_SAMPLE) worstSetup = String(last.label);
    break; // only first matching field
  }

  return {
    scope,
    generatedAt: new Date(),
    windowStart: window.from,
    windowEnd: window.to,
    tradeCount: trades.length,
    insights,
    summary: {
      netPnl: kpis.netProfit,
      winRate: kpis.winRate,
      tradeCount: kpis.closedTrades,
      bestSetup,
      worstSetup,
    },
  };
}
