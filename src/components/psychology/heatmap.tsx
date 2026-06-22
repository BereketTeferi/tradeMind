'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { HeatmapData } from '@/lib/services/psychology';

interface HeatmapProps {
  data: HeatmapData;
  className?: string;
}

const PROFIT_COLOR = '#10b981';
const LOSS_COLOR = '#ef4444';

export function Heatmap({ data, className }: HeatmapProps) {
  if (data.xLabels.length === 0 || data.yLabels.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-foreground-muted">
        Not enough data to render heatmap.
      </div>
    );
  }

  // Determine color scale range
  const values = data.cells.map((c) => c.value).filter((v) => v !== 0 && Number.isFinite(v));
  const min = values.length > 0 ? Math.min(...values) : 0;
  const max = values.length > 0 ? Math.max(...values) : 0;
  const range = max - min || 1;

  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full border-separate" style={{ borderSpacing: 4 }}>
        <thead>
          <tr>
            <th className="w-24" />
            {data.yLabels.map((y) => (
              <th key={String(y)} className="px-2 text-center font-mono text-[10px] uppercase tracking-wider text-foreground-subtle">
                {y}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.xLabels.map((x) => (
            <tr key={x}>
              <td className="pr-2 text-right font-mono text-[10px] uppercase tracking-wider text-foreground-subtle">
                {x}
              </td>
              {data.yLabels.map((y) => {
                const cell = data.cells.find((c) => c.x === x && String(c.y) === String(y));
                const v = cell?.value ?? 0;
                const count = cell?.count ?? 0;
                const intensity = count === 0 ? 0 : (v - min) / range;

                // Map intensity → color. For avgPnl: profit (green) when positive, loss (red) when negative.
                const bg =
                  count === 0
                    ? 'transparent'
                    : data.metric === 'avgPnl'
                    ? v >= 0
                      ? `rgba(16, 185, 129, ${0.15 + intensity * 0.7})`
                      : `rgba(239, 68, 68, ${0.15 + (1 - intensity) * 0.7})`
                    : `rgba(59, 130, 246, ${0.15 + intensity * 0.7})`;

                const textColor =
                  count === 0
                    ? 'text-foreground-subtle'
                    : Math.abs(intensity) > 0.5
                    ? 'text-foreground'
                    : 'text-foreground-muted';

                return (
                  <td
                    key={`${x}-${y}`}
                    className={cn(
                      'h-12 min-w-[64px] rounded-md text-center font-mono text-xs',
                      textColor,
                    )}
                    style={{ background: bg }}
                    title={
                      count === 0
                        ? `${x} × ${y}: no trades`
                        : `${x} × ${y}: ${data.metric === 'avgPnl' ? '$' + v.toFixed(2) : data.metric === 'count' ? v + ' trades' : (v * 100).toFixed(0) + '% win'} (${count} trade${count === 1 ? '' : 's'})`
                    }
                  >
                    {count === 0 ? '—' : data.metric === 'avgPnl' ? (v >= 0 ? '+' : '') + v.toFixed(0) : v.toFixed(0)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex items-center justify-center gap-3 text-[10px] uppercase tracking-wider text-foreground-subtle">
        <span>Loss</span>
        <div className="h-1.5 w-32 rounded-full" style={{ background: 'linear-gradient(90deg, #ef4444 0%, #6b7280 50%, #10b981 100%)' }} />
        <span>Profit</span>
      </div>
    </div>
  );
}
