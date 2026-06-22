'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import { getFieldAnalytics } from '@/lib/actions/analytics';
import type { FieldValueBreakdown } from '@/lib/services/analytics';

export function FieldAnalyticsWidget({ fieldId, fieldName }: { fieldId: string; fieldName?: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['field-analytics', fieldId],
    queryFn: () => getFieldAnalytics(fieldId),
    staleTime: 30_000,
  });

  if (error) {
    return (
      <Card className="h-full">
        <CardContent className="flex h-full items-center justify-center text-sm text-loss">
          Failed to load analytics
        </CardContent>
      </Card>
    );
  }

  const title = data?.field.name ?? fieldName ?? 'Field Analytics';
  const type = data?.field.type;

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>Auto-aggregated · {type?.replace('_', '-').toLowerCase()}</CardDescription>
          </div>
          {data && data.breakdown.length > 0 && (
            <Badge variant="default">{data.breakdown.length}</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-1.5 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : !data || data.breakdown.length === 0 ? (
          <p className="py-8 text-center text-sm text-foreground-muted">
            No data yet for this field.
          </p>
        ) : (
          data.breakdown.map((row) => <FieldRow key={String(row.value)} row={row} />)
        )}
      </CardContent>
    </Card>
  );
}

function FieldRow({ row }: { row: FieldValueBreakdown }) {
  const positive = row.netPnl > 0;
  const negative = row.netPnl < 0;

  return (
    <div className="group flex items-center gap-3 rounded-md border border-transparent px-3 py-2 transition-colors hover:border-border hover:bg-card-hover">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">{row.label}</span>
          <span className="font-mono text-[10px] text-foreground-subtle">
            {row.tradeCount} trade{row.tradeCount === 1 ? '' : 's'}
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] text-foreground-muted">
          <span>{(row.winRate * 100).toFixed(0)}% win</span>
          <span>·</span>
          <span>RR {row.avgRR != null ? row.avgRR.toFixed(1) : '—'}</span>
        </div>
      </div>
      <div
        className={cn(
          'flex items-center gap-1.5 font-mono text-sm tabular-nums',
          positive ? 'text-profit' : negative ? 'text-loss' : 'text-foreground-muted',
        )}
      >
        {positive ? <TrendingUp className="size-3.5" /> : negative ? <TrendingDown className="size-3.5" /> : null}
        {row.netPnl >= 0 ? '+' : '-'}${Math.abs(row.netPnl).toFixed(2)}
      </div>
    </div>
  );
}
