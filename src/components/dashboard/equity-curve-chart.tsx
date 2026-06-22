'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS, AXIS_STYLE } from '@/lib/chart-theme';
import type { EquityPoint } from '@/lib/services/dashboard';

interface EquityCurveChartProps {
  data: EquityPoint[];
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatLongDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function EquityCurveChart({ data }: EquityCurveChartProps) {
  if (data.length === 0) {
    return <EmptyChart label="Log trades to see your equity curve" />;
  }

  const formatX = formatDate;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="equityFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.35} />
            <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="equityStroke" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor={CHART_COLORS.primary} />
            <stop offset="100%" stopColor={CHART_COLORS.purple} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={formatX}
          stroke={CHART_COLORS.axis}
          tick={AXIS_STYLE}
          tickLine={false}
          axisLine={false}
          minTickGap={32}
        />
        <YAxis
          stroke={CHART_COLORS.axis}
          tick={AXIS_STYLE}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0))}
          width={48}
        />
        <Tooltip content={<EquityTooltip />} cursor={{ stroke: CHART_COLORS.text, strokeWidth: 1, strokeDasharray: '4 4' }} />
        <Area
          type="monotone"
          dataKey="cumulative"
          stroke="url(#equityStroke)"
          strokeWidth={2}
          fill="url(#equityFill)"
          animationDuration={800}
          animationEasing="ease-out"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function EquityTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: EquityPoint }> }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]!.payload;
  const pnlTone = point.tradePnl > 0 ? 'text-profit' : point.tradePnl < 0 ? 'text-loss' : 'text-foreground-muted';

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
        {formatLongDate(point.date)}
      </div>
      <div className="mt-1 font-mono text-sm">
        <span className="text-foreground-muted">Cum: </span>
        <span className={point.cumulative >= 0 ? 'text-profit' : 'text-loss'}>
          {point.cumulative >= 0 ? '+' : ''}${point.cumulative.toFixed(2)}
        </span>
      </div>
      <div className="mt-0.5 font-mono text-xs">
        <span className="text-foreground-muted">Trade: </span>
        <span className={pnlTone}>
          {point.tradePnl >= 0 ? '+' : ''}${point.tradePnl.toFixed(2)}
        </span>
      </div>
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-foreground-muted">
      {label}
    </div>
  );
}
