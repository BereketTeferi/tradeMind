'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui';
import { getSymbolAnalytics } from '@/lib/actions/analytics';
import { cn } from '@/lib/utils';

export function SymbolAnalyticsWidget() {
  const { data, isLoading } = useQuery({
    queryKey: ['symbol-analytics'],
    queryFn: () => getSymbolAnalytics(),
    staleTime: 30_000,
  });

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Symbol Analysis</CardTitle>
        <CardDescription>Performance by instrument</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1.5 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : !data || data.length === 0 ? (
          <p className="py-8 text-center text-sm text-foreground-muted">No trades yet.</p>
        ) : (
          data.map((s) => (
            <div
              key={s.symbol}
              className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-card-hover"
            >
              <div className="min-w-0 flex-1">
                <div className="font-mono text-sm font-medium tracking-wide text-foreground">{s.symbol}</div>
                <div className="font-mono text-[11px] text-foreground-muted">
                  {s.tradeCount} trade{s.tradeCount === 1 ? '' : 's'} · {(s.winRate * 100).toFixed(0)}% win · RR {s.avgRR != null ? s.avgRR.toFixed(1) : '—'}
                </div>
              </div>
              <div
                className={cn(
                  'font-mono text-sm tabular-nums',
                  s.netPnl > 0 ? 'text-profit' : s.netPnl < 0 ? 'text-loss' : 'text-foreground-muted',
                )}
              >
                {s.netPnl >= 0 ? '+' : '-'}${Math.abs(s.netPnl).toFixed(2)}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
