'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  BookOpen,
  BarChart3,
  Brain,
  Upload,
  Sparkles,
  Settings,
  Menu,
  X,
  LogOut,
  Palette,
  Sliders,
  LayoutGrid,
} from 'lucide-react';
import { useUIStore } from '@/stores/ui-store';
import { signOut } from 'next-auth/react';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui';
import type { Session } from 'next-auth';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Trade Journal', href: '/journal', icon: BookOpen },
  { label: 'Dashboards', href: '/dashboards', icon: LayoutGrid },
  { label: 'Psychology', href: '/psychology', icon: Brain },
  { label: 'AI Insights', href: '/insights', icon: Sparkles },
  { label: 'Import', href: '/import', icon: Upload },
  { label: 'Analytics', href: '/analytics', icon: BarChart3, badge: 'Soon' },
];

interface DashboardShellProps {
  user: Session['user'];
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen);

  return (
    <div className="relative flex min-h-screen bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-background-elevated/80 backdrop-blur-2xl transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-border">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Logo size="sm" />
            <span className="font-semibold tracking-tight">TradeMind</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="size-5" />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'group flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all',
                      isActive
                        ? 'bg-primary/10 text-primary shadow-glow-blue/20'
                        : 'text-foreground-muted hover:bg-card-hover hover:text-foreground',
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={cn(
                          'size-4 transition-colors',
                          isActive ? 'text-primary' : 'text-foreground-muted',
                        )}
                      />
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="rounded-md bg-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-foreground-subtle">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="my-4 h-px bg-border" />

          <ul className="space-y-1">
            <li>
              <Link
                href="/settings"
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all',
                  pathname === '/settings'
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground-muted hover:bg-card-hover hover:text-foreground',
                )}
              >
                <Settings className="size-4" />
                Settings
              </Link>
            </li>
            <li>
              <Link
                href="/settings/fields"
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all',
                  pathname.startsWith('/settings/fields')
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground-muted hover:bg-card-hover hover:text-foreground',
                )}
              >
                <Sliders className="size-4" />
                Custom fields
              </Link>
            </li>
            <li>
              <Link
                href="/design"
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all',
                  pathname.startsWith('/design')
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground-muted hover:bg-card-hover hover:text-foreground',
                )}
              >
                <Palette className="size-4" />
                Design system
              </Link>
            </li>
          </ul>
        </nav>

        {/* User footer */}
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-md p-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-blue to-accent-purple text-sm font-semibold text-white">
              {user.name?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-foreground">
                {user.name ?? 'Trader'}
              </div>
              <div className="truncate text-xs text-foreground-subtle">{user.email}</div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => signOut({ callbackUrl: '/' })}
              aria-label="Sign out"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Top bar (mobile) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-xl lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="size-5" />
          </Button>
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo size="sm" />
            <span className="font-semibold tracking-tight">TradeMind</span>
          </Link>
          <div className="w-10" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="page-enter mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
