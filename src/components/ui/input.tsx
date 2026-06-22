'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, startIcon, endIcon, error, ...props }, ref) => {
    if (startIcon || endIcon) {
      return (
        <div className="space-y-1.5">
          <div
            className={cn(
              'flex h-10 items-center gap-2 rounded-md border border-border bg-input/60 px-3 text-sm transition-all',
              'placeholder:text-foreground-subtle',
              'focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/30 focus-within:bg-input',
              'hover:border-border-strong',
              error && 'border-loss focus-within:border-loss focus-within:ring-loss/30',
              className,
            )}
          >
            {startIcon && <span className="text-foreground-subtle">{startIcon}</span>}
            <input
              type={type}
              ref={ref}
              className="flex-1 bg-transparent text-foreground outline-none placeholder:text-foreground-subtle disabled:cursor-not-allowed disabled:opacity-50"
              {...props}
            />
            {endIcon && <span className="text-foreground-subtle">{endIcon}</span>}
          </div>
          {error && <p className="text-xs text-loss">{error}</p>}
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        <input
          type={type}
          ref={ref}
          className={cn(
            'flex h-10 w-full rounded-md border border-border bg-input/60 px-3 py-2 text-sm text-foreground transition-all',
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
    );
  },
);
Input.displayName = 'Input';

export { Input };
