'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Brain, Sparkles, Target, Plus, Heart, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  StatCard,
  EmptyState,
  Badge,
  Button,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui';
import { Heatmap } from './heatmap';
import { formatCurrency } from '@/lib/utils';
import {
  PSYCHOLOGY_TEMPLATES,
  detectPsychologyFields,
  computeDisciplineScore,
  computeEmotionConfidenceHeatmap,
  computeConfidenceCorrelation,
  type PsychologyFields,
} from '@/lib/services/psychology';
import { aggregateByFieldValue, type TradeWithValue } from '@/lib/services/analytics';
import { getTradesForAnalytics } from '@/lib/actions/analytics';
import { getFields, createField } from '@/lib/actions/fields';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';

interface PsychologyDashboardProps {
  initialFields: DynamicFieldDefinition[];
}

export function PsychologyDashboard({ initialFields }: PsychologyDashboardProps) {
  const router = useRouter();
  const qc = useQueryClient();

  const { data: fields = initialFields } = useQuery({
    queryKey: ['psychology-fields'],
    queryFn: () => getFields() as Promise<DynamicFieldDefinition[]>,
    initialData: initialFields,
    staleTime: 30_000,
  });

  const detected = React.useMemo<PsychologyFields>(() => {
    return detectPsychologyFields(
      fields.map((f) => ({ id: f.id, key: f.key, name: f.name, type: f.type })),
    );
  }, [fields]);

  const { data: trades } = useQuery({
    queryKey: ['psychology-trades'],
    queryFn: () => getTradesForAnalytics(),
    staleTime: 30_000,
  });

  const hasAnyPsych = Boolean(
    detected.emotionField ||
      detected.confidenceField ||
      detected.disciplineField ||
      detected.stressField ||
      detected.other.length > 0,
  );

  if (!hasAnyPsych) {
    return <NoPsychologyState />;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Brain className="size-5 text-accent-purple" />
          <h1 className="text-2xl font-semibold tracking-tight">Psychology</h1>
          <Badge variant="default">Auto-detected</Badge>
        </div>
        <p className="text-sm text-foreground-muted">
          Insights from your psychology fields — no extra setup needed.
        </p>
      </div>

      {/* Detected fields */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detected psychology fields</CardTitle>
          <CardDescription>Fields we identified as psychology-related</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {detected.emotionField && <Badge variant="default">🎭 {detected.emotionField.name}</Badge>}
          {detected.confidenceField && <Badge variant="default">💪 {detected.confidenceField.name}</Badge>}
          {detected.disciplineField && <Badge variant="default">📋 {detected.disciplineField.name}</Badge>}
          {detected.stressField && <Badge variant="default">😰 {detected.stressField.name}</Badge>}
          {detected.other.map((f) => (
            <Badge variant="secondary" key={f.id}>{f.name}</Badge>
          ))}
        </CardContent>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="heatmap">Heatmap</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab detected={detected} trades={trades ?? []} />
        </TabsContent>

        <TabsContent value="heatmap">
          <HeatmapTab detected={detected} trades={trades ?? []} />
        </TabsContent>

        <TabsContent value="templates">
          <TemplatesTab
            onApplied={() => {
              qc.invalidateQueries({ queryKey: ['psychology-fields'] });
              router.refresh();
            }}
            hasFields={Object.entries({
              emotion: detected.emotionField,
              confidence: detected.confidenceField,
              followed_plan: detected.disciplineField,
              stress_level: detected.stressField,
            }).filter(([_, v]) => v).map(([k]) => k)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// === Tabs ====================================================================

function OverviewTab({ detected, trades }: { detected: PsychologyFields; trades: TradeWithValue[] }) {
  const emotionBreakdown = detected.emotionField
    ? aggregateByFieldValue(trades, detected.emotionField.key)
    : [];

  const disciplineScore = detected.disciplineField
    ? computeDisciplineScore(trades, detected.disciplineField.key)
    : null;

  const confidenceCorr = detected.confidenceField
    ? computeConfidenceCorrelation(trades, detected.confidenceField.key)
    : [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {disciplineScore && (
          <StatCard
            label="Discipline Score"
            value={`${(disciplineScore.score * 100).toFixed(0)}%`}
            delta={{
              value: `${disciplineScore.followedTrades}/${disciplineScore.totalTrades}`,
              direction: 'flat',
            }}
            tone={disciplineScore.score >= 0.7 ? 'profit' : disciplineScore.score >= 0.4 ? 'neutral' : 'loss'}
            icon={<Check />}
          />
        )}
        {disciplineScore && disciplineScore.totalTrades > 0 && (
          <StatCard
            label="Avg P&L · Followed"
            value={
              disciplineScore.avgPnlFollowed >= 0
                ? '+' + formatCurrency(disciplineScore.avgPnlFollowed)
                : '-' + formatCurrency(Math.abs(disciplineScore.avgPnlFollowed))
            }
            tone={disciplineScore.avgPnlFollowed >= 0 ? 'profit' : 'loss'}
            icon={<Target />}
          />
        )}
        {disciplineScore && disciplineScore.totalTrades > 0 && (
          <StatCard
            label="Avg P&L · Broke Rules"
            value={
              disciplineScore.avgPnlNotFollowed >= 0
                ? '+' + formatCurrency(disciplineScore.avgPnlNotFollowed)
                : '-' + formatCurrency(Math.abs(disciplineScore.avgPnlNotFollowed))
            }
            tone={disciplineScore.avgPnlNotFollowed >= 0 ? 'profit' : 'loss'}
            icon={<X />}
          />
        )}
        {emotionBreakdown[0] && (
          <StatCard
            label="Best Emotion"
            value={String(emotionBreakdown[0].label)}
            delta={{
              value: `${(emotionBreakdown[0].winRate * 100).toFixed(0)}% win`,
              direction: 'flat',
            }}
            tone="profit"
            icon={<Heart />}
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {detected.emotionField && emotionBreakdown.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Win Rate by {detected.emotionField.name}</CardTitle>
              <CardDescription>How each emotion affects outcomes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {emotionBreakdown.map((row) => (
                <div key={String(row.value)} className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-card-hover">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{row.label}</span>
                      <span className="font-mono text-[10px] text-foreground-subtle">
                        {row.tradeCount} trades
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-profit"
                        style={{ width: `${row.winRate * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="font-mono text-xs tabular-nums text-foreground-muted">
                    {(row.winRate * 100).toFixed(0)}%
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {detected.confidenceField && confidenceCorr.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Confidence Correlation</CardTitle>
              <CardDescription>Avg P&amp;L by {detected.confidenceField.name}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-full items-end gap-2">
                {confidenceCorr.map((b) => {
                  const max = Math.max(...confidenceCorr.map((x) => Math.abs(x.avgPnl)));
                  const h = max > 0 ? (Math.abs(b.avgPnl) / max) * 100 : 0;
                  const positive = b.avgPnl >= 0;
                  return (
                    <div key={b.confidence} className="flex flex-1 flex-col items-center gap-1">
                      <div className="font-mono text-[10px] text-foreground-subtle">
                        {b.avgPnl >= 0 ? '+' : ''}${b.avgPnl.toFixed(0)}
                      </div>
                      <div
                        className={positive ? 'w-full rounded-t bg-profit/70' : 'w-full rounded-t bg-loss/70'}
                        style={{ height: `${h}%`, minHeight: 4 }}
                      />
                      <div className="font-mono text-[10px] text-foreground-muted">
                        {b.confidence}★ ({b.tradeCount})
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function HeatmapTab({ detected, trades }: { detected: PsychologyFields; trades: TradeWithValue[] }) {
  const [metric, setMetric] = React.useState<'avgPnl' | 'count' | 'winRate'>('avgPnl');

  if (!detected.emotionField || !detected.confidenceField) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Brain className="size-6 text-foreground-subtle" />
          <h3 className="font-medium text-foreground">Need both Emotion and Confidence fields</h3>
          <p className="max-w-md text-sm text-foreground-muted">
            Heatmaps need a categorical X axis (emotion) and a numeric Y axis (confidence).
            Apply the Psychology starter template to get both.
          </p>
        </CardContent>
      </Card>
    );
  }

  const data = computeEmotionConfidenceHeatmap(
    trades,
    detected.emotionField.key,
    detected.confidenceField.key,
    metric,
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              {detected.emotionField.name} × {detected.confidenceField.name}
            </CardTitle>
            <CardDescription>
              Color intensity shows{' '}
              {metric === 'avgPnl' ? 'average P&L' : metric === 'count' ? 'trade count' : 'win rate'}.
            </CardDescription>
          </div>
          <Tabs value={metric} onValueChange={(v) => setMetric(v as typeof metric)}>
            <TabsList>
              <TabsTrigger value="avgPnl">Avg P&amp;L</TabsTrigger>
              <TabsTrigger value="count">Count</TabsTrigger>
              <TabsTrigger value="winRate">Win rate</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        <Heatmap data={data} />
      </CardContent>
    </Card>
  );
}

function TemplatesTab({ onApplied, hasFields }: { onApplied: () => void; hasFields: string[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {PSYCHOLOGY_TEMPLATES.map((tpl) => (
        <Card key={tpl.id}>
          <CardHeader>
            <CardTitle>{tpl.name}</CardTitle>
            <CardDescription>{tpl.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              {tpl.fields.map((f) => {
                const already = hasFields.includes(f.key);
                return (
                  <div
                    key={f.key}
                    className="flex items-center justify-between rounded-md border border-border bg-card/40 px-3 py-2 text-sm"
                  >
                    <span>
                      <span className="font-medium">{f.name}</span>
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-foreground-subtle">
                        {f.type}
                      </span>
                    </span>
                    {already ? (
                      <Badge variant="profit">Created</Badge>
                    ) : (
                      <Badge variant="secondary">New</Badge>
                    )}
                  </div>
                );
              })}
            </div>
            <Button
              onClick={async () => {
                try {
                  for (const f of tpl.fields) {
                    if (hasFields.includes(f.key)) continue;
                    await createField({
                      name: f.name,
                      key: f.key,
                      type: f.type,
                      required: f.required,
                      options: f.options ?? [],
                    });
                  }
                  toast.success(`Applied "${tpl.name}"`);
                  onApplied();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : 'Failed to apply template');
                }
              }}
              disabled={tpl.fields.every((f) => hasFields.includes(f.key))}
            >
              {tpl.fields.every((f) => hasFields.includes(f.key))
                ? 'All fields already exist'
                : `Apply template (${tpl.fields.filter((f) => !hasFields.includes(f.key)).length} new)`}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function NoPsychologyState() {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Brain className="size-5 text-accent-purple" />
          <h1 className="text-2xl font-semibold tracking-tight">Psychology</h1>
        </div>
        <p className="text-sm text-foreground-muted">
          Track your mental state alongside your trades.
        </p>
      </div>
      <EmptyState
        icon={<Brain className="size-5" />}
        title="No psychology fields yet"
        description="Create fields like Emotion, Confidence, and Followed Plan to start seeing insights about how your mental state affects your trading."
        action={
          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <Button
              onClick={async () => {
                for (const f of PSYCHOLOGY_TEMPLATES[0]!.fields) {
                  try {
                    await createField({
                      name: f.name,
                      key: f.key,
                      type: f.type,
                      required: f.required,
                      options: f.options ?? [],
                    });
                  } catch {
                    /* field may already exist */
                  }
                }
                toast.success('Applied starter pack');
                router.refresh();
              }}
            >
              <Sparkles />
              Apply starter pack
            </Button>
            <Link href="/settings/fields">
              <Button variant="outline">
                <Plus />
                Custom fields
              </Button>
            </Link>
          </div>
        }
      />
    </div>
  );
}
