'use client';

import { Flame, Snowflake } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { cn } from '@/lib/utils';

interface StreakWidgetProps {
  type: 'win' | 'loss' | 'none';
  count: number;
}

export function StreakWidget({ type, count }: StreakWidgetProps) {
  if (type === 'none' || count === 0) {
    return (
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-foreground-subtle">
                Current Streak
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                —
              </p>
              <p className="mt-1 text-xs text-foreground-muted">No closed trades yet</p>
            </div>
            <div className="flex size-9 items-center justify-center rounded-md bg-muted text-foreground-muted">
              <Flame className="size-4" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isWin = type === 'win';
  const Icon = isWin ? Flame : Snowflake;
  const tone = isWin ? 'profit' : 'loss';
  const subtitle = isWin
    ? count === 1
      ? 'Hot start'
      : `${count} consecutive wins`
    : count === 1
      ? 'Cold start'
      : `${count} consecutive losses`;

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-foreground-subtle">
              Current Streak
            </p>
            <p
              className={cn(
                'mt-2 font-mono text-2xl font-semibold tabular-nums',
                isWin ? 'text-profit' : 'text-loss',
              )}
            >
              {count}
            </p>
            <p className="mt-1 text-xs text-foreground-muted">{subtitle}</p>
          </div>
          <div
            className={cn(
              'flex size-9 items-center justify-center rounded-md',
              isWin ? 'bg-profit-subtle text-profit' : 'bg-loss-subtle text-loss',
              isWin && 'animate-pulse-glow',
            )}
          >
            <Icon className="size-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
