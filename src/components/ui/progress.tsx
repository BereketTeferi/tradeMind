'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
  tone?: 'default' | 'profit' | 'loss';
  indeterminate?: boolean;
}

export function Progress({
  value = 0,
  max = 100,
  tone = 'default',
  indeterminate = false,
  className,
  ...props
}: ProgressProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));

  const toneClass = {
    default: 'bg-primary',
    profit: 'bg-profit',
    loss: 'bg-loss',
  }[tone];

  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemax={max}
      className={cn(
        'relative h-1.5 w-full overflow-hidden rounded-full bg-muted',
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          'h-full transition-all duration-500 ease-out',
          toneClass,
          indeterminate && 'animate-pulse-glow w-1/3',
        )}
        style={indeterminate ? undefined : { width: `${pct}%` }}
      />
    </div>
  );
}
