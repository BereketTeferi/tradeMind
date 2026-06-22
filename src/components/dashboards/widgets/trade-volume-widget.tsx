'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui';
import { CHART_COLORS, AXIS_STYLE } from '@/lib/chart-theme';
import { getTradeVolume } from '@/lib/actions/analytics';

export function TradeVolumeWidget() {
  const { data, isLoading } = useQuery({
    queryKey: ['trade-volume'],
    queryFn: () => getTradeVolume(12),
    staleTime: 30_000,
  });

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Trade Volume</CardTitle>
        <CardDescription>Trades per month</CardDescription>
      </CardHeader>
      <CardContent className="h-72 p-2">
        {isLoading || !data ? (
          <div className="h-full animate-pulse rounded bg-muted" />
        ) : data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-foreground-muted">
            No trades yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="volGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.9} />
                  <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                stroke={CHART_COLORS.axis}
                tick={AXIS_STYLE}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                stroke={CHART_COLORS.axis}
                tick={AXIS_STYLE}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                width={32}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const m = payload[0]!.payload;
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
                        {m.label}
                      </div>
                      <div className="mt-0.5 font-mono text-xs">
                        <span className="text-foreground">{m.count}</span>{' '}
                        <span className="text-foreground-muted">trade{m.count === 1 ? '' : 's'}</span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="count" fill="url(#volGrad)" radius={[4, 4, 0, 0]} animationDuration={800} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
