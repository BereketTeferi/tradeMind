'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Calendar,
  Activity,
  RefreshCw,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Badge,
  Tabs,
  TabsList,
  TabsTrigger,
  Button,
  EmptyState,
} from '@/components/ui';
import { cn, formatCurrency } from '@/lib/utils';
import { getTradesForAnalytics } from '@/lib/actions/analytics';
import { getFields } from '@/lib/actions/fields';
import {
  generateInsights,
  type Insight,
  type InsightTone,
  type InsightCategory,
  type ReportScope,
} from '@/lib/services/insights';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';

const TONE_META: Record<
  InsightTone,
  { icon: React.ComponentType<{ className?: string }>; color: string; bg: string; ring: string; label: string }
> = {
  positive: {
    icon: TrendingUp,
    color: 'text-profit',
    bg: 'bg-profit-subtle',
    ring: 'ring-profit/30',
    label: 'Strength',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-loss',
    bg: 'bg-loss-subtle',
    ring: 'ring-loss/30',
    label: 'Warning',
  },
  opportunity: {
    icon: Lightbulb,
    color: 'text-amber-400',
    bg: 'bg-amber-500/[0.08]',
    ring: 'ring-amber-500/30',
    label: 'Opportunity',
  },
  neutral: {
    icon: CheckCircle2,
    color: 'text-foreground-muted',
    bg: 'bg-muted',
    ring: 'ring-border',
    label: 'Note',
  },
};

const CATEGORY_LABEL: Record<InsightCategory, string> = {
  setup: 'Setup',
  symbol: 'Symbol',
  timing: 'Timing',
  discipline: 'Discipline',
  risk: 'Risk',
  psychology: 'Psychology',
  streak: 'Streak',
  overview: 'Overview',
};

export function InsightsView({ initialFields }: { initialFields: DynamicFieldDefinition[] }) {
  const [scope, setScope] = React.useState<ReportScope>('weekly');

  const { data: fields = initialFields } = useQuery({
    queryKey: ['insights-fields'],
    queryFn: () => getFields() as Promise<DynamicFieldDefinition[]>,
    initialData: initialFields,
    staleTime: 60_000,
  });

  const { data: trades } = useQuery({
    queryKey: ['insights-trades'],
    queryFn: () => getTradesForAnalytics(),
    staleTime: 30_000,
  });

  const report = React.useMemo(() => {
    if (!trades) return null;
    return generateInsights(
      trades,
      fields.map((f) => ({ id: f.id, key: f.key, name: f.name, type: f.type })),
      scope,
    );
  }, [trades, fields, scope]);

  if (!report || (report.tradeCount === 0 && report.insights.length === 0)) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-accent-purple" />
            <h1 className="text-2xl font-semibold tracking-tight">AI Insights</h1>
            <Badge variant="default">Data-driven</Badge>
          </div>
          <p className="text-sm text-foreground-muted">
            Actionable insights from your actual trading data — no hallucination.
          </p>
        </div>
        <EmptyState
          icon={<Sparkles className="size-5" />}
          title="Need more trade data"
          description="Log at least 5 closed trades and insights will start appearing here. The engine analyzes your patterns across setups, symbols, psychology fields, and risk metrics."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-accent-purple" />
            <h1 className="text-2xl font-semibold tracking-tight">AI Insights</h1>
            <Badge variant="default">Data-driven</Badge>
          </div>
          <p className="text-sm text-foreground-muted">
            {report.scope === 'all' ? 'All-time' : report.scope === 'daily' ? 'Last 24 hours' : report.scope === 'weekly' ? 'Last 7 days' : 'Last 30 days'} ·{' '}
            <span className="text-foreground">{report.tradeCount} trade{report.tradeCount === 1 ? '' : 's'}</span> analyzed
          </p>
        </div>

        <Tabs value={scope} onValueChange={(v) => setScope(v as ReportScope)}>
          <TabsList>
            <TabsTrigger value="daily">Day</TabsTrigger>
            <TabsTrigger value="weekly">Week</TabsTrigger>
            <TabsTrigger value="monthly">Month</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">Net P&L</div>
            <div
              className={cn(
                'mt-1 font-mono text-xl font-semibold tabular-nums',
                report.summary.netPnl > 0 ? 'text-profit' : report.summary.netPnl < 0 ? 'text-loss' : 'text-foreground',
              )}
            >
              {report.summary.netPnl >= 0 ? '+' : '-'}{formatCurrency(Math.abs(report.summary.netPnl))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">Win Rate</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
              {(report.summary.winRate * 100).toFixed(1)}%
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">Trades</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
              {report.summary.tradeCount}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">Insights</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
              {report.insights.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      {report.insights.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <CheckCircle2 className="size-6 text-profit" />
            <h3 className="font-medium text-foreground">Looking good — no actionable insights right now</h3>
            <p className="max-w-md text-sm text-foreground-muted">
              Log more trades (ideally with your custom fields filled out) and we'll surface
              patterns worth paying attention to.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {report.insights.map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      )}

      {/* Footer */}
      <p className="text-center text-xs text-foreground-subtle">
        All insights are computed from your actual trading data. No statistics are hallucinated.
        Generated {new Date().toLocaleTimeString()}.
      </p>
    </div>
  );
}

// === Insight card ===========================================================

function InsightCard({ insight }: { insight: Insight }) {
  const meta = TONE_META[insight.tone];
  const Icon = meta.icon;

  return (
    <Card className={cn('relative overflow-hidden', 'ring-1', meta.ring)}>
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', meta.bg, meta.color)}>
            <Icon className="size-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono text-[10px]">
                {CATEGORY_LABEL[insight.category]}
              </Badge>
              <Badge variant={insight.tone === 'positive' ? 'profit' : insight.tone === 'warning' ? 'loss' : 'secondary'}>
                {meta.label}
              </Badge>
              <span className="text-[10px] text-foreground-subtle">
                Confidence: {(insight.confidence * 100).toFixed(0)}%
              </span>
            </div>
            <h3 className="text-base font-semibold text-foreground">{insight.title}</h3>
            <p className="text-sm text-foreground-muted">{insight.description}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="font-mono text-[11px] text-foreground-subtle">
                📊 {insight.evidence}
              </span>
              {insight.action && (
                <span className="text-[11px] text-primary">
                  → {insight.action}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
