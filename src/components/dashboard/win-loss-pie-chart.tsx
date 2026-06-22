'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CHART_COLORS } from '@/lib/chart-theme';
import type { WinLossSlice } from '@/lib/services/dashboard';

interface WinLossPieChartProps {
  data: WinLossSlice[];
}

export function WinLossPieChart({ data }: WinLossPieChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-foreground-muted">
        No trades yet.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex-1 min-h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="90%"
              paddingAngle={2}
              stroke="rgba(0,0,0,0.4)"
              strokeWidth={2}
              animationDuration={800}
              animationEasing="ease-out"
            >
              {data.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip content={<PieTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <Center total={total} data={data} />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        {data.map((s) => (
          <div key={s.name} className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ background: s.color }}
            />
            <span className="text-foreground-muted">{s.name}</span>
            <span className="ml-auto font-mono tabular-nums text-foreground">
              {s.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Center({ total, data }: { total: number; data: WinLossSlice[] }) {
  const winSlice = data.find((s) => s.name === 'Win');
  const winRate = winSlice ? ((winSlice.value / total) * 100).toFixed(1) : '0';

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
      <div className="font-mono text-3xl font-semibold tabular-nums text-foreground">
        {winRate}%
      </div>
      <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">
        Win rate
      </div>
      <div className="mt-1 font-mono text-[11px] text-foreground-muted">
        {total} trades
      </div>
    </div>
  );
}

function PieTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: WinLossSlice }>;
}) {
  if (!active || !payload?.length) return null;
  const s = payload[0]!.payload;

  return (
    <div
      style={{
        background: 'rgba(17, 19, 23, 0.95)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 8,
        padding: '6px 10px',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="size-2 rounded-full"
          style={{ background: s.color }}
        />
        <span className="font-mono text-xs text-foreground">
          {s.name}: {s.value}
        </span>
      </div>
    </div>
  );
}
