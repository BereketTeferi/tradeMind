// Recharts uses inline styles for many things. This module exports the colors
// and tooltip styling used across all dashboard charts.

export const CHART_COLORS = {
  profit: '#10b981',
  loss: '#ef4444',
  primary: '#3b82f6',
  purple: '#a855f7',
  cyan: '#06b6d4',
  muted: '#6b7280',
  axis: '#4b5563',
  grid: 'rgba(255, 255, 255, 0.06)',
  text: '#a1a8b3',
  textStrong: '#f5f6f7',
} as const;

export const AXIS_STYLE = {
  fontSize: 11,
  fill: CHART_COLORS.text,
  fontFamily: 'var(--font-jetbrains), ui-monospace, monospace',
} as const;

export const TOOLTIP_STYLE = {
  background: 'rgba(17, 19, 23, 0.95)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  borderRadius: '8px',
  backdropFilter: 'blur(12px)',
  padding: '8px 12px',
  color: CHART_COLORS.textStrong,
  fontFamily: 'var(--font-inter), system-ui, sans-serif',
  fontSize: '12px',
  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
} as const;
