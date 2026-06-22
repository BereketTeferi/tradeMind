import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Kbd — keyboard shortcut indicator.
 * Phase 4 (Trade Journal) uses these heavily.
 */
function Kbd({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 select-none items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-foreground-muted',
        className,
      )}
      {...props}
    />
  );
}

function KbdGroup({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('inline-flex items-center gap-1 [&_kbd]:rounded-md', className)}
      {...props}
    />
  );
}

export { Kbd, KbdGroup };
