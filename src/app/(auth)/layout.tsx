import Link from 'next/link';
import { Sparkles } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Background aurora */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute -top-1/2 left-1/2 size-[800px] -translate-x-1/2 rounded-full bg-accent-blue/15 blur-[120px]" />
        <div className="absolute -bottom-1/3 left-1/3 size-[600px] rounded-full bg-accent-purple/15 blur-[120px]" />
      </div>

      {/* Logo */}
      <Link href="/" className="group mb-8 flex items-center gap-2.5">
        <div className="relative flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-accent-blue to-accent-purple shadow-glow-blue">
          <Sparkles className="size-5 text-white" />
          <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-accent-blue to-accent-purple opacity-50 blur-md transition-opacity group-hover:opacity-80" />
        </div>
        <span className="text-lg font-semibold tracking-tight">TradeMind</span>
      </Link>

      <div className="w-full max-w-md page-enter">{children}</div>

      <p className="mt-8 text-center text-xs text-foreground-subtle">
        © {new Date().getFullYear()} TradeMind. All rights reserved.
      </p>
    </div>
  );
}
