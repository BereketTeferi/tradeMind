'use client';

import * as React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from './card';
import { Eyebrow } from './typography';

/**
 * StatCard — the canonical KPI tile.
 *
 * Used everywhere: dashboard, headers, summary strips.
 * Numerics always mono + tabular. Optional sparkline + delta indicator.
 */
type Tone = 'profit' | 'loss' | 'neutral';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  delta?: {
    value: string; // pre-formatted, e.g. "+12.4%"
    direction?: 'up' | 'down' | 'flat';
    context?: string; // "vs last week"
  };
  icon?: React.ReactNode;
  tone?: Tone;
  sparkline?: React.ReactNode; // pass a small SVG/chart
  loading?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  icon,
  tone = 'neutral',
  sparkline,
  loading,
  className,
}: StatCardProps) {
  const deltaTone =
    delta?.direction === 'up'
      ? 'text-profit'
      : delta?.direction === 'down'
      ? 'text-loss'
      : 'text-foreground-muted';

  const DeltaIcon =
    delta?.direction === 'up'
      ? TrendingUp
      : delta?.direction === 'down'
      ? TrendingDown
      : Minus;

  const iconTone = {
    profit: 'bg-profit-subtle text-profit',
    loss: 'bg-loss-subtle text-loss',
    neutral: 'bg-muted text-foreground-muted',
  }[tone];

  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <Eyebrow>{label}</Eyebrow>
            {loading ? (
              <div className="mt-2 h-7 w-24 animate-pulse rounded bg-muted" />
            ) : (
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                {value}
              </div>
            )}
            {delta && !loading && (
              <div className={cn('mt-1.5 flex items-center gap-1 text-xs', deltaTone)}>
                <DeltaIcon className="size-3" />
                <span className="font-mono font-medium">{delta.value}</span>
                {delta.context && (
                  <span className="text-foreground-subtle">{delta.context}</span>
                )}
              </div>
            )}
          </div>
          {icon && (
            <div className={cn('flex size-9 items-center justify-center rounded-md', iconTone)}>
              {icon}
            </div>
          )}
        </div>

        {sparkline && (
          <div className="mt-4 h-10 w-full">{sparkline}</div>
        )}
      </div>
    </Card>
  );
}
