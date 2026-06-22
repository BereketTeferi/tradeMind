'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface SparklineProps {
  data: number[];
  tone?: 'profit' | 'loss' | 'primary' | 'muted';
  className?: string;
  height?: number;
}

/**
 * Tiny inline SVG line chart — used inside StatCard / inline lists.
 * No external dependencies, no re-render jank.
 */
export function Sparkline({ data, tone = 'primary', className, height = 40 }: SparklineProps) {
  if (data.length === 0) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const stroke = {
    profit: '#10b981',
    loss: '#ef4444',
    primary: '#3b82f6',
    muted: '#6b7280',
  }[tone];

  const fillOpacity = 0.15;

  const w = 100;
  const h = 40;
  const stepX = w / (data.length - 1 || 1);

  const points = data.map((v, i) => {
    const x = i * stepX;
    const y = h - ((v - min) / range) * h;
    return [x, y] as const;
  });

  const linePath = points
    .map(([x, y], i) => (i === 0 ? `M${x},${y}` : `L${x},${y}`))
    .join(' ');

  const areaPath =
    `M0,${h} ` +
    points.map(([x, y]) => `L${x},${y}`).join(' ') +
    ` L${w},${h} Z`;

  const id = React.useId();

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={cn('w-full', className)}
      style={{ height }}
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={fillOpacity} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${id})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
