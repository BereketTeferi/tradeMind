'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface AnimatedNumberProps {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}

/**
 * AnimatedNumber — smoothly counts from 0 → value on mount.
 * Used for KPI values to give the dashboard a premium fintech feel.
 */
export function AnimatedNumber({
  value,
  format = (n) => n.toFixed(2),
  duration = 800,
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = React.useState(0);
  const startTime = React.useRef<number | null>(null);
  const rafRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const start = performance.now();
    startTime.current = start;

    const tick = (now: number) => {
      const elapsed = now - (startTime.current ?? start);
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  return <span className={cn('tabular-nums', className)}>{format(display)}</span>;
}
