'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  Target,
  Activity,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
} from 'lucide-react';
import { WidgetType } from '@prisma/client';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { StreakWidget } from '@/components/dashboard/streak-widget';
import { EquityCurveChart } from '@/components/dashboard/equity-curve-chart';
import { MonthlyPerformanceChart } from '@/components/dashboard/monthly-performance-chart';
import { WinLossPieChart } from '@/components/dashboard/win-loss-pie-chart';
import { formatCurrency } from '@/lib/utils';
import {
  computeDashboardKpis,
  computeEquityCurve,
  computeMonthlyPerformance,
  computeWinLossDistribution,
  type TradeLike,
} from '@/lib/services/dashboard';
import { getTradesForAnalytics } from '@/lib/actions/analytics';
import { FieldAnalyticsWidget } from './widgets/field-analytics-widget';
import { SymbolAnalyticsWidget } from './widgets/symbol-analytics-widget';
import { TradeVolumeWidget } from './widgets/trade-volume-widget';
import { DrawdownWidget } from './widgets/drawdown-widget';

interface WidgetProps {
  widget: {
    id: string;
    type: WidgetType;
    config: Record<string, unknown> | null;
  };
}

export function WidgetRenderer({ widget }: WidgetProps) {
  const config = (widget.config ?? {}) as { fieldId?: string; fieldName?: string };

  switch (widget.type) {
    case WidgetType.NET_PROFIT:
      return <KpiWidget label="Net Profit" valueKey="netProfit" format={(v) => (v >= 0 ? '+' : '-') + formatCurrency(Math.abs(v))} icon={<TrendingUp />} />;
    case WidgetType.WIN_RATE:
      return <KpiWidget label="Win Rate" valueKey="winRate" format={(v) => `${(v * 100).toFixed(1)}%`} icon={<Target />} />;
    case WidgetType.PROFIT_FACTOR:
      return <KpiWidget label="Profit Factor" valueKey="profitFactor" format={(v) => (v === Infinity ? '∞' : v.toFixed(2))} icon={<BarChart3 />} />;
    case WidgetType.AVERAGE_RR:
      return <KpiWidget label="Average RR" valueKey="averageRR" format={(v) => v > 0 ? v.toFixed(2) : '—'} icon={<Activity />} />;
    case WidgetType.TOTAL_TRADES:
      return <KpiWidget label="Total Trades" valueKey="totalTrades" format={(v) => v.toLocaleString()} icon={<Activity />} />;
    case WidgetType.LARGEST_WIN:
      return <KpiWidget label="Largest Win" valueKey="largestWin" format={(v) => v > 0 ? '+' + formatCurrency(v) : '$0.00'} icon={<ArrowUpRight />} />;
    case WidgetType.LARGEST_LOSS:
      return <KpiWidget label="Largest Loss" valueKey="largestLoss" format={(v) => v < 0 ? '-' + formatCurrency(Math.abs(v)) : '$0.00'} icon={<ArrowDownRight />} />;
    case WidgetType.CURRENT_STREAK:
      return <StreakWidgetByKey />;
    case WidgetType.EQUITY_CURVE:
      return <EquityCurveWidget />;
    case WidgetType.MONTHLY_PERFORMANCE:
      return <MonthlyPerfWidget />;
    case WidgetType.WIN_LOSS_PIE:
      return <WinLossPieWidget />;
    case WidgetType.TRADE_VOLUME:
      return <TradeVolumeWidget />;
    case WidgetType.DRAWDOWN:
      return <DrawdownWidget />;
    case WidgetType.SYMBOL_ANALYSIS:
      return <SymbolAnalyticsWidget />;
    case WidgetType.FIELD_ANALYTICS:
      return config.fieldId ? (
        <FieldAnalyticsWidget fieldId={config.fieldId} fieldName={config.fieldName} />
      ) : (
        <PlaceholderWidget label="Field Analytics" hint="No field selected" />
      );
    default:
      return null;
  }
}

// === KPI widget ==============================================================

function KpiWidget({
  label,
  valueKey,
  format,
  icon,
}: {
  label: string;
  valueKey: keyof ReturnType<typeof computeDashboardKpis>;
  format: (v: number) => string;
  icon: React.ReactNode;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-kpis'],
    queryFn: async () => {
      const trades = await getTradesForAnalytics();
      return computeDashboardKpis(toTradeLikes(trades));
    },
    staleTime: 30_000,
  });

  const value = data?.[valueKey];

  return (
    <Card className="h-full">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-foreground-subtle">{label}</p>
            {isLoading || value == null ? (
              <div className="mt-2 h-7 w-24 animate-pulse rounded bg-muted" />
            ) : (
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                <AnimatedNumber value={Number(value)} format={format} />
              </p>
            )}
          </div>
          <div className="flex size-9 items-center justify-center rounded-md bg-muted text-foreground-muted">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StreakWidgetByKey() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-kpis'], // share cache with KPI widgets
    queryFn: async () => {
      const trades = await getTradesForAnalytics();
      return computeDashboardKpis(toTradeLikes(trades));
    },
    staleTime: 30_000,
  });

  if (isLoading || !data) {
    return (
      <Card className="h-full">
        <CardContent className="p-5">
          <div className="h-7 w-16 animate-pulse rounded bg-muted" />
        </CardContent>
      </Card>
    );
  }
  return <StreakWidget type={data.currentStreak.type} count={data.currentStreak.count} />;
}

// === Chart widgets ===========================================================

function EquityCurveWidget() {
  const { data, isLoading } = useQuery({
    queryKey: ['widget-equity'],
    queryFn: async () => {
      const trades = await getTradesForAnalytics();
      return computeEquityCurve(toTradeLikes(trades));
    },
    staleTime: 30_000,
  });

  return (
    <ChartCard title="Equity Curve" subtitle="Cumulative P&L">
      {isLoading || !data ? (
        <div className="h-full animate-pulse rounded bg-muted" />
      ) : (
        <EquityCurveChart data={data} />
      )}
    </ChartCard>
  );
}

function MonthlyPerfWidget() {
  const { data, isLoading } = useQuery({
    queryKey: ['widget-monthly'],
    queryFn: async () => {
      const trades = await getTradesForAnalytics();
      return computeMonthlyPerformance(toTradeLikes(trades), 12);
    },
    staleTime: 30_000,
  });

  return (
    <ChartCard title="Monthly Performance" subtitle="Net P&L · last 12 months">
      {isLoading || !data ? (
        <div className="h-full animate-pulse rounded bg-muted" />
      ) : (
        <MonthlyPerformanceChart data={data} />
      )}
    </ChartCard>
  );
}

function WinLossPieWidget() {
  const { data, isLoading } = useQuery({
    queryKey: ['widget-winloss'],
    queryFn: async () => {
      const trades = await getTradesForAnalytics();
      return computeWinLossDistribution(toTradeLikes(trades));
    },
    staleTime: 30_000,
  });

  return (
    <ChartCard title="Win / Loss" subtitle="Distribution">
      {isLoading || !data ? (
        <div className="flex h-full items-center justify-center text-sm text-foreground-muted">
          No trades yet.
        </div>
      ) : data.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-foreground-muted">
          No trades yet.
        </div>
      ) : (
        <WinLossPieChart data={data} />
      )}
    </ChartCard>
  );
}

// === Helpers =================================================================

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="h-72 p-2">{children}</CardContent>
    </Card>
  );
}

function PlaceholderWidget({ label, hint }: { label: string; hint: string }) {
  return (
    <Card className="h-full">
      <CardContent className="flex h-full items-center justify-center text-sm text-foreground-muted">
        <div className="text-center">
          <Sparkles className="mx-auto mb-2 size-5" />
          <div className="font-medium text-foreground">{label}</div>
          <div>{hint}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function toTradeLikes(trades: Awaited<ReturnType<typeof getTradesForAnalytics>>): TradeLike[] {
  return trades.map((t) => ({
    openDate: t.openDate,
    pnl: t.pnl,
    riskReward: t.riskReward,
    direction: t.direction,
  }));
}
