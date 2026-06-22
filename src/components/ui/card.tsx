import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Glassmorphism card — the core surface of TradeMind.
 *
 * Variants:
 *  - default: subtle glass surface
 *  - elevated: stronger blur + shadow, for emphasis
 *  - bordered: cleaner border-led look
 *  - gradient: animated gradient border (premium accents)
 */
type CardVariant = 'default' | 'elevated' | 'bordered' | 'gradient';

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { variant?: CardVariant }
>(({ className, variant = 'default', ...props }, ref) => {
  const variantClasses: Record<CardVariant, string> = {
    default:
      'bg-card border border-card-border backdrop-blur-xl shadow-glass',
    elevated:
      'bg-card border border-card-border backdrop-blur-2xl shadow-glass-lg',
    bordered:
      'bg-transparent border border-border',
    gradient:
      'relative bg-card border border-card-border backdrop-blur-xl shadow-glass before:absolute before:inset-0 before:rounded-[inherit] before:p-[1px] before:bg-gradient-to-br before:from-accent-blue/40 before:via-accent-purple/30 before:to-transparent before:[mask:linear-gradient(#000,#000)_content-box,linear-gradient(#000,#000)] before:[-webkit-mask-composite:xor] before:[mask-composite:exclude] before:pointer-events-none',
  };

  return (
    <div
      ref={ref}
      className={cn(
        'rounded-lg text-card-foreground',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
});
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col gap-1.5 p-6', className)} {...props} />
  ),
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('text-lg font-semibold leading-none tracking-tight text-foreground', className)}
      {...props}
    />
  ),
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('text-sm text-foreground-muted', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
  ),
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center p-6 pt-0', className)} {...props} />
  ),
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
