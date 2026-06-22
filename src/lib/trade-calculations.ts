// =============================================================================
// TradeMind — Trade calculations (pure functions)
// =============================================================================
// All calculation logic lives here so it's testable without a DB and Phase 6
// can reuse the same functions for KPIs / Equity Curve.
// =============================================================================

import type { Direction } from '@prisma/client';

export interface TradeInput {
  direction: Direction;
  quantity: number;
  entryPrice: number | null;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  openDate: Date | null;
  closeDate: Date | null;
}

export interface TradeComputed {
  pnl: number | null;
  riskReward: number | null;
  duration: number | null; // minutes
  isWin: boolean | null;   // null if exit missing
  isBreakeven: boolean;
}

// === P&L =====================================================================

/**
 * Compute price-difference P&L.
 * Long:  (exit - entry) * qty
 * Short: (entry - exit) * qty
 *
 * This is "per-unit" P&L (in instrument's price units). For real currency
 * conversion, you'd multiply by contract size & FX — left as a future
 * enhancement.
 *
 * Returns null if entry or exit is missing.
 */
export function computePnl(input: TradeInput): number | null {
  if (input.entryPrice == null || input.exitPrice == null) return null;
  const diff =
    input.direction === 'LONG'
      ? input.exitPrice - input.entryPrice
      : input.entryPrice - input.exitPrice;
  return diff * input.quantity;
}

// === Risk:Reward =============================================================

/**
 * Risk:Reward ratio = |target - entry| / |entry - stop|
 * Returns null if any input is missing or stop is zero.
 */
export function computeRiskReward(input: TradeInput): number | null {
  if (input.entryPrice == null) return null;
  if (input.takeProfit == null && input.stopLoss == null) return null;
  if (input.takeProfit != null && input.stopLoss != null) {
    const reward = Math.abs(input.takeProfit - input.entryPrice);
    const risk = Math.abs(input.entryPrice - input.stopLoss);
    if (risk === 0) return null;
    return reward / risk;
  }
  return null;
}

// === Duration =================================================================

/**
 * Duration in minutes. Returns null if either date is missing.
 */
export function computeDuration(input: TradeInput): number | null {
  if (!input.openDate || !input.closeDate) return null;
  const ms = input.closeDate.getTime() - input.openDate.getTime();
  if (ms < 0) return null;
  return Math.floor(ms / 60_000);
}

// === Win / Loss ===============================================================

export function computeIsWin(pnl: number | null): boolean | null {
  if (pnl == null) return null;
  return pnl > 0;
}

export function computeIsBreakeven(pnl: number | null): boolean {
  return pnl != null && pnl === 0;
}

// === All at once =============================================================

export function computeAll(input: TradeInput): TradeComputed {
  const pnl = computePnl(input);
  return {
    pnl,
    riskReward: computeRiskReward(input),
    duration: computeDuration(input),
    isWin: computeIsWin(pnl),
    isBreakeven: computeIsBreakeven(pnl),
  };
}

// === Formatting helpers ======================================================

/** Format duration as human-readable. */
export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null) return '—';
  if (minutes < 1) return '< 1m';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMin = minutes % 60;
  if (hours < 24) {
    return remainingMin > 0 ? `${hours}h ${remainingMin}m` : `${hours}h`;
  }
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  if (days < 7) {
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  }
  const weeks = Math.floor(days / 7);
  return `${weeks}w`;
}

/** Format price as a price — keeps trailing zeros minimal. */
export function formatPrice(price: number | null | undefined, decimals = 5): string {
  if (price == null) return '—';
  return price.toFixed(decimals).replace(/\.?0+$/, '');
}
