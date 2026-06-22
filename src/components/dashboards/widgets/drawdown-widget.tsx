'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui';
import { CHART_COLORS, AXIS_STYLE } from '@/lib/chart-theme';
import { getDrawdown } from '@/lib/actions/analytics';

export function DrawdownWidget() {
  const { data, isLoading } = useQuery({
    queryKey: ['drawdown'],
    queryFn: () => getDrawdown(),
    staleTime: 30_000,
  });

  const maxDrawdown = data ? Math.min(...data.map((p) => p.drawdown)) : 0;

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Drawdown</CardTitle>
            <CardDescription>Distance from equity peak</CardDescription>
          </div>
          {data && data.length > 0 && (
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">Max</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-loss">
                {maxDrawdown < 0 ? '-' : ''}${Math.abs(maxDrawdown).toFixed(2)}
              </div>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="h-72 p-2">
        {isLoading || !data ? (
          <div className="h-full animate-pulse rounded bg-muted" />
        ) : data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-foreground-muted">
            No closed trades yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="ddGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.loss} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={CHART_COLORS.loss} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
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
                tickFormatter={(v: number) => (v >= 0 ? '$0' : `-$${Math.abs(v).toFixed(0)}`)}
                width={56}
              />
              <ReferenceLine y={0} stroke={CHART_COLORS.axis} strokeDasharray="2 2" />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0]!.payload;
                  return (
                    <div
                      style={{
                        background: 'rgba(17, 19, 23, 0.95)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 8,
                        padding: '6px 10px',
                        backdropFilter: 'blur(12px)',
                      }}
                    >
                      <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">
                        {new Date(p.date).toLocaleDateString()}
                      </div>
                      <div className="mt-0.5 font-mono text-xs">
                        <span className="text-foreground-muted">DD: </span>
                        <span className="text-loss">{p.drawdown < 0 ? '-' : ''}${Math.abs(p.drawdown).toFixed(2)}</span>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="drawdown"
                stroke={CHART_COLORS.loss}
                strokeWidth={2}
                fill="url(#ddGrad)"
                animationDuration={800}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
