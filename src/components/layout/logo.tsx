import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Logo({ size = 'md', className }: LogoProps) {
  const sizes = {
    sm: 'size-7 [&_svg]:size-3.5',
    md: 'size-9 [&_svg]:size-5',
    lg: 'size-12 [&_svg]:size-6',
  };

  return (
    <div className={cn('relative flex items-center justify-center rounded-lg bg-gradient-to-br from-accent-blue to-accent-purple shadow-glow-blue', sizes[size], className)}>
      <Sparkles className="text-white" />
      <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-accent-blue to-accent-purple opacity-50 blur-md" />
    </div>
  );
}
