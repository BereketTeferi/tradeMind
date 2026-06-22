import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Typography primitives — the voice of TradeMind.
 *
 * Design intent: terminal-precision + fintech polish.
 *  - Eyebrow labels for section IDs (uppercase, mono, faint)
 *  - Display headings (tight tracking, gradient optional)
 *  - Body text (muted by default)
 *  - Numerics (always mono, tabular)
 */

export function Eyebrow({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'font-mono text-[10px] uppercase tracking-[0.2em] text-foreground-subtle',
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function Stat({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  // For KPI numbers: always mono, tabular, never wraps.
  return (
    <span
      className={cn('font-mono text-foreground tabular-nums', className)}
      {...props}
    >
      {children}
    </span>
  );
}

export function H1({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn('text-3xl font-semibold tracking-tight sm:text-4xl', className)}
      {...props}
    >
      {children}
    </h1>
  );
}

export function H2({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn('text-2xl font-semibold tracking-tight', className)}
      {...props}
    >
      {children}
    </h2>
  );
}

export function H3({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-lg font-semibold tracking-tight', className)}
      {...props}
    >
      {children}
    </h3>
  );
}

export function Text({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-sm text-foreground-muted', className)} {...props}>
      {children}
    </p>
  );
}

export function Muted({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs text-foreground-subtle', className)} {...props}>
      {children}
    </p>
  );
}
