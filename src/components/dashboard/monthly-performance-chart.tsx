'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS, AXIS_STYLE } from '@/lib/chart-theme';
import type { MonthlyPoint } from '@/lib/services/dashboard';

interface MonthlyPerformanceChartProps {
  data: MonthlyPoint[];
}

export function MonthlyPerformanceChart({ data }: MonthlyPerformanceChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-foreground-muted">
        Need at least one closed trade for monthly performance.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="monthlyProfit" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.profit} stopOpacity={0.9} />
            <stop offset="100%" stopColor={CHART_COLORS.profit} stopOpacity={0.4} />
          </linearGradient>
          <linearGradient id="monthlyLoss" x1="0" x2="0" y1="1" y2="0">
            <stop offset="0%" stopColor={CHART_COLORS.loss} stopOpacity={0.9} />
            <stop offset="100%" stopColor={CHART_COLORS.loss} stopOpacity={0.4} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="label"
          stroke={CHART_COLORS.axis}
          tick={AXIS_STYLE}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke={CHART_COLORS.axis}
          tick={AXIS_STYLE}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0))}
          width={48}
        />
        <Tooltip
          content={<MonthlyTooltip />}
          cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
        />
        <Bar dataKey="netPnl" radius={[4, 4, 0, 0]} animationDuration={800}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.netPnl >= 0 ? 'url(#monthlyProfit)' : 'url(#monthlyLoss)'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function MonthlyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: MonthlyPoint }>;
}) {
  if (!active || !payload?.length) return null;
  const m = payload[0]!.payload;
  const tone = m.netPnl >= 0 ? 'text-profit' : 'text-loss';
  const winRate = m.tradeCount > 0 ? ((m.winCount / m.tradeCount) * 100).toFixed(0) : '0';

  return (
    <div
      style={{
        background: 'rgba(17, 19, 23, 0.95)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 8,
        padding: '8px 12px',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
      }}
    >
      <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">
        {m.label}
      </div>
      <div className="mt-1 font-mono text-sm">
        <span className="text-foreground-muted">Net: </span>
        <span className={tone}>
          {m.netPnl >= 0 ? '+$' : '-$'}{Math.abs(m.netPnl).toFixed(2)}
        </span>
      </div>
      <div className="mt-0.5 font-mono text-xs text-foreground-muted">
        {m.tradeCount} trades · {winRate}% win
      </div>
    </div>
  );
}
