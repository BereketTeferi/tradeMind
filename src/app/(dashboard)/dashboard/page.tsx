import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  computeDashboardKpis,
  computeEquityCurve,
  computeMonthlyPerformance,
  computeWinLossDistribution,
  type TradeLike,
} from '@/lib/services/dashboard';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Badge,
  StatCard,
  Sparkline,
  Eyebrow,
} from '@/components/ui';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Activity,
  BarChart3,
  Flame,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import Link from 'next/link';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { EquityCurveChart } from '@/components/dashboard/equity-curve-chart';
import { MonthlyPerformanceChart } from '@/components/dashboard/monthly-performance-chart';
import { WinLossPieChart } from '@/components/dashboard/win-loss-pie-chart';
import { StreakWidget } from '@/components/dashboard/streak-widget';
import { DashboardSkeleton } from '@/components/dashboard/dashboard-skeleton';
import { formatCurrency } from '@/lib/utils';

export const metadata = {
  title: 'Dashboard',
};

async function DashboardData() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const userId = session.user.id;

  // Fetch last 12 months of trades (more than enough for monthly perf)
  const since = new Date();
  since.setFullYear(since.getFullYear() - 1);

  const trades = await prisma.trade.findMany({
    where: { userId, openDate: { gte: since } },
    select: {
      id: true,
      openDate: true,
      pnl: true,
      riskReward: true,
      direction: true,
      symbol: true,
      exitPrice: true,
      quantity: true,
    },
    orderBy: { openDate: 'asc' },
  });

  const tradeLikes: (TradeLike & { symbol: string; quantity: number; exitPrice: number | null })[] =
    trades.map((t) => ({
      openDate: t.openDate,
      pnl: t.pnl,
      riskReward: t.riskReward,
      direction: t.direction,
      symbol: t.symbol,
      quantity: t.quantity,
      exitPrice: t.exitPrice,
    }));

  const kpis = computeDashboardKpis(tradeLikes);
  const equityCurve = computeEquityCurve(tradeLikes);
  const monthly = computeMonthlyPerformance(tradeLikes, 12);
  const distribution = computeWinLossDistribution(tradeLikes);

  return (
    <DashboardContent
      kpis={kpis}
      equityCurve={equityCurve}
      monthly={monthly}
      distribution={distribution}
      firstName={session?.user?.name?.split(' ')[0] ?? 'Trader'}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardData />
    </Suspense>
  );
}

// === Presentation =============================================================

interface DashboardContentProps {
  kpis: ReturnType<typeof computeDashboardKpis>;
  equityCurve: ReturnType<typeof computeEquityCurve>;
  monthly: ReturnType<typeof computeMonthlyPerformance>;
  distribution: ReturnType<typeof computeWinLossDistribution>;
  firstName: string;
}

function DashboardContent({ kpis, equityCurve, monthly, distribution, firstName }: DashboardContentProps) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const equitySparkline =
    equityCurve.length > 1 ? equityCurve.map((p) => p.cumulative) : undefined;

  const hasAnyTrades = kpis.totalTrades > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Eyebrow>Dashboard</Eyebrow>
          <h1 className="text-3xl font-semibold tracking-tight">
            {greeting}, <span className="gradient-text">{firstName}</span>
          </h1>
          <p className="text-sm text-foreground-muted">
            Your trading performance, live.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/journal"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            View journal
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Net Profit"
          value={
            kpis.netProfit === 0
              ? '$0.00'
              : (kpis.netProfit > 0 ? '+' : '-') + formatCurrency(Math.abs(kpis.netProfit))
          }
          delta={
            kpis.netProfit > 0
              ? { value: 'Profit', direction: 'up' }
              : kpis.netProfit < 0
              ? { value: 'Loss', direction: 'down' }
              : { value: 'Flat', direction: 'flat' }
          }
          tone={kpis.netProfit > 0 ? 'profit' : kpis.netProfit < 0 ? 'loss' : 'neutral'}
          icon={kpis.netProfit >= 0 ? <TrendingUp /> : <TrendingDown />}
          sparkline={equitySparkline && (
            <Sparkline data={equitySparkline} tone={kpis.netProfit >= 0 ? 'profit' : 'loss'} />
          )}
        />

        <StatCard
          label="Win Rate"
          value={`${(kpis.winRate * 100).toFixed(1)}%`}
          delta={{
            value: `${Math.round(kpis.closedTrades * kpis.winRate)}/${kpis.closedTrades}`,
            direction: 'flat',
          }}
          icon={<Target />}
        />

        <StatCard
          label="Profit Factor"
          value={
            kpis.profitFactor === Infinity
              ? '∞'
              : kpis.profitFactor.toFixed(2)
          }
          delta={{ value: 'closed', direction: 'flat' }}
          icon={<BarChart3 />}
        />

        <StatCard
          label="Average RR"
          value={kpis.averageRR != null ? kpis.averageRR.toFixed(2) : '—'}
          delta={{ value: 'achieved', direction: 'flat' }}
          tone={kpis.averageRR != null && kpis.averageRR >= 2 ? 'profit' : 'neutral'}
        />

        <StatCard
          label="Total Trades"
          value={kpis.totalTrades.toLocaleString()}
          delta={{
            value: `${kpis.closedTrades} closed`,
            direction: 'flat',
          }}
          icon={<Activity />}
        />

        <StreakWidget type={kpis.currentStreak.type} count={kpis.currentStreak.count} />

        <StatCard
          label="Largest Win"
          value={
            kpis.largestWin > 0
              ? '+' + formatCurrency(kpis.largestWin)
              : '$0.00'
          }
          tone={kpis.largestWin > 0 ? 'profit' : 'neutral'}
          icon={<ArrowUpRight />}
        />

        <StatCard
          label="Largest Loss"
          value={
            kpis.largestLoss < 0
              ? '-' + formatCurrency(Math.abs(kpis.largestLoss))
              : '$0.00'
          }
          tone={kpis.largestLoss < 0 ? 'loss' : 'neutral'}
          icon={<ArrowDownRight />}
        />
      </div>

      {/* Main charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Equity Curve</CardTitle>
                <CardDescription>
                  Cumulative P&amp;L over time
                  {equityCurve.length > 0 && (
                    <> · {equityCurve.length} closed trade{equityCurve.length === 1 ? '' : 's'}</>
                  )}
                </CardDescription>
              </div>
              <Badge variant="default">Live</Badge>
            </div>
          </CardHeader>
          <CardContent className="h-72 p-2">
            <EquityCurveChart data={equityCurve} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Win / Loss</CardTitle>
                <CardDescription>Distribution</CardDescription>
              </div>
              <Badge variant="secondary">{distribution.length} categories</Badge>
            </div>
          </CardHeader>
          <CardContent className="h-72 p-2">
            <WinLossPieChart data={distribution} />
          </CardContent>
        </Card>
      </div>

      {/* Monthly + footer */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Monthly Performance</CardTitle>
              <CardDescription>Net P&amp;L by month — last 12 months</CardDescription>
            </div>
            <Badge variant="secondary">{monthly.length} months</Badge>
          </div>
        </CardHeader>
        <CardContent className="h-72 p-2">
          <MonthlyPerformanceChart data={monthly} />
        </CardContent>
      </Card>

      {!hasAnyTrades && <FirstTradeCTA />}
    </div>
  );
}

function FirstTradeCTA() {
  return (
    <Card variant="gradient" className="overflow-hidden">
      <div className="relative p-6 sm:p-8">
        <div className="absolute -right-12 -top-12 size-48 rounded-full bg-accent-blue/20 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 size-48 rounded-full bg-accent-purple/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Flame className="size-4 text-accent-purple" />
              <Badge variant="default">Ready when you are</Badge>
            </div>
            <h2 className="text-xl font-semibold sm:text-2xl">
              Your dashboard is ready.
            </h2>
            <p className="max-w-xl text-sm text-foreground-muted">
              Log your first trade to see live KPIs, your equity curve, win-rate analytics,
              and custom-field breakdowns — all auto-generated.
            </p>
          </div>
          <Link href="/journal">
            <span className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-glow-blue hover:brightness-110">
              Log your first trade
              <ArrowUpRight className="size-4" />
            </span>
          </Link>
        </div>
      </div>
    </Card>
  );
}
