'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Type, Hash, List, BarChart3, Sparkles, TrendingUp, Target, Activity, Flame, ArrowUpRight, ArrowDownRight, Layers, PieChart, LineChart, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  Button,
  Card,
  CardContent,
  Badge,
  Input,
  Label,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { addWidget } from '@/lib/actions/dashboards';
import { WidgetType } from '@prisma/client';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';

interface WidgetPaletteProps {
  dashboardId: string;
  fields: DynamicFieldDefinition[];
  onChange: () => void;
}

const WIDGET_CATALOG: Array<{
  type: WidgetType;
  label: string;
  description: string;
  category: 'kpi' | 'chart' | 'analysis';
  icon: React.ComponentType<{ className?: string }>;
  defaultWidth: number;
}> = [
  { type: WidgetType.NET_PROFIT, label: 'Net Profit', description: 'Total P&L', category: 'kpi', icon: TrendingUp, defaultWidth: 3 },
  { type: WidgetType.WIN_RATE, label: 'Win Rate', description: 'Closed winners %', category: 'kpi', icon: Target, defaultWidth: 3 },
  { type: WidgetType.PROFIT_FACTOR, label: 'Profit Factor', description: 'Gross P / Gross L', category: 'kpi', icon: BarChart3, defaultWidth: 3 },
  { type: WidgetType.AVERAGE_RR, label: 'Average RR', description: 'Mean risk:reward', category: 'kpi', icon: Activity, defaultWidth: 3 },
  { type: WidgetType.TOTAL_TRADES, label: 'Total Trades', description: 'Closed + open', category: 'kpi', icon: Layers, defaultWidth: 3 },
  { type: WidgetType.LARGEST_WIN, label: 'Largest Win', description: 'Best trade', category: 'kpi', icon: ArrowUpRight, defaultWidth: 3 },
  { type: WidgetType.LARGEST_LOSS, label: 'Largest Loss', description: 'Worst trade', category: 'kpi', icon: ArrowDownRight, defaultWidth: 3 },
  { type: WidgetType.CURRENT_STREAK, label: 'Current Streak', description: 'Consecutive wins/losses', category: 'kpi', icon: Flame, defaultWidth: 3 },

  { type: WidgetType.EQUITY_CURVE, label: 'Equity Curve', description: 'Cumulative P&L over time', category: 'chart', icon: LineChart, defaultWidth: 8 },
  { type: WidgetType.MONTHLY_PERFORMANCE, label: 'Monthly Performance', description: 'Net P&L by month', category: 'chart', icon: BarChart3, defaultWidth: 12 },
  { type: WidgetType.WIN_LOSS_PIE, label: 'Win / Loss Pie', description: 'Distribution', category: 'chart', icon: PieChart, defaultWidth: 4 },
  { type: WidgetType.TRADE_VOLUME, label: 'Trade Volume', description: 'Trades per month', category: 'chart', icon: BarChart3, defaultWidth: 6 },
  { type: WidgetType.DRAWDOWN, label: 'Drawdown', description: 'Distance from peak', category: 'chart', icon: TrendingDown, defaultWidth: 6 },

  { type: WidgetType.SYMBOL_ANALYSIS, label: 'Symbol Analysis', description: 'Per-symbol KPIs', category: 'analysis', icon: Sparkles, defaultWidth: 6 },
  { type: WidgetType.FIELD_ANALYTICS, label: 'Field Analytics', description: 'Per-field breakdown', category: 'analysis', icon: Hash, defaultWidth: 6 },
];

export function WidgetPalette({ dashboardId, fields, onChange }: WidgetPaletteProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        Add widget
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="xl" className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add widget</DialogTitle>
            <DialogDescription>Pick a widget to add to this dashboard.</DialogDescription>
          </DialogHeader>

          <WidgetCatalog
            fields={fields}
            onPick={async (type, config, width, height) => {
              try {
                await addWidget(dashboardId, {
                  type,
                  width: width ?? 6,
                  height: height ?? 'md',
                  config: config ?? null,
                });
                toast.success('Widget added');
                onChange();
                setOpen(false);
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Failed to add widget');
              }
            }}
          />

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// === Catalog ================================================================

function WidgetCatalog({
  fields,
  onPick,
}: {
  fields: DynamicFieldDefinition[];
  onPick: (type: WidgetType, config?: Record<string, unknown>, width?: number, height?: 'sm' | 'md' | 'lg') => void;
}) {
  const [pendingField, setPendingField] = React.useState<string | null>(null);

  const handleClick = (item: typeof WIDGET_CATALOG[number]) => {
    if (item.type === WidgetType.FIELD_ANALYTICS) {
      if (fields.length === 0) {
        toast.error('Create a custom field first to use this widget');
        return;
      }
      // Show field selector
      setPendingField(item.type);
      return;
    }
    onPick(item.type, undefined, item.defaultWidth ?? 6, 'md');
  };

  if (pendingField === WidgetType.FIELD_ANALYTICS) {
    return (
      <div className="space-y-3">
        <Label>Pick a field</Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {fields.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                onPick(
                  WidgetType.FIELD_ANALYTICS,
                  { fieldId: f.id, fieldName: f.name },
                  6,
                  'md',
                );
                setPendingField(null);
              }}
              className="flex items-center justify-between rounded-md border border-border bg-card/40 p-3 text-left transition-colors hover:border-border-strong hover:bg-card-hover"
            >
              <div>
                <div className="font-medium text-foreground">{f.name}</div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-foreground-subtle">
                  {f.type.replace('_', '-').toLowerCase()}
                </div>
              </div>
              <Badge variant="secondary">Select</Badge>
            </button>
          ))}
        </div>
        <Button variant="outline" onClick={() => setPendingField(null)}>
          Back
        </Button>
      </div>
    );
  }

  const grouped = {
    kpi: WIDGET_CATALOG.filter((w) => w.category === 'kpi'),
    chart: WIDGET_CATALOG.filter((w) => w.category === 'chart'),
    analysis: WIDGET_CATALOG.filter((w) => w.category === 'analysis'),
  };

  return (
    <div className="space-y-5">
      {(['kpi', 'chart', 'analysis'] as const).map((cat) => (
        <div key={cat} className="space-y-2">
          <Label className="capitalize">{cat === 'kpi' ? 'KPI cards' : cat === 'chart' ? 'Charts' : 'Analysis'}</Label>
          <div
            className={cn(
              'grid gap-2',
              cat === 'kpi' ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-1 md:grid-cols-2',
            )}
          >
            {grouped[cat].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  onClick={() => handleClick(item)}
                  className="flex items-start gap-3 rounded-md border border-border bg-card/40 p-3 text-left transition-colors hover:border-border-strong hover:bg-card-hover"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-foreground">{item.label}</div>
                    <div className="text-xs text-foreground-muted">{item.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
