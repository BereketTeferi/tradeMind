'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <div className="space-y-1.5">
      <textarea
        ref={ref}
        className={cn(
          'flex min-h-[80px] w-full rounded-md border border-border bg-input/60 px-3 py-2 text-sm text-foreground transition-all resize-y',
          'placeholder:text-foreground-subtle',
          'focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:bg-input',
          'hover:border-border-strong',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-loss focus:border-loss focus:ring-loss/30',
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-loss">{error}</p>}
    </div>
  ),
);
Textarea.displayName = 'Textarea';

export { Textarea };
