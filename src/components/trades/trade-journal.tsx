'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Search, X, Filter, TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Input,
  Card,
  CardContent,
  StatCard,
  Badge,
  Sparkline,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  EmptyState,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Label,
  Separator,
} from '@/components/ui';
import { TradesTable } from './trades-table';
import { TradeForm } from './trade-form';
import { useKeyboardShortcut } from '@/hooks/use-keyboard-shortcut';
import {
  listTrades,
  createTrade,
  updateTrade,
  deleteTrade,
  type TradeWithValues,
  type SortField,
  type SortDir,
} from '@/lib/actions/trades';
import type { DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';
import { getFields } from '@/lib/actions/fields';
import { formatCurrency } from '@/lib/utils';

interface TradeJournalProps {
  initialTrades: TradeWithValues[];
  initialTotal: number;
  initialFields: DynamicFieldDefinition[];
}

const PAGE_SIZE = 50;

export function TradeJournal({
  initialTrades,
  initialTotal,
  initialFields,
}: TradeJournalProps) {
  const router = useRouter();
  const [trades, setTrades] = React.useState(initialTrades);
  const [total, setTotal] = React.useState(initialTotal);
  const [fields, setFields] = React.useState(initialFields);
  const [search, setSearch] = React.useState('');
  const [direction, setDirection] = React.useState<'ALL' | 'LONG' | 'SHORT'>('ALL');
  const [dateRange, setDateRange] = React.useState<'ALL' | 'WEEK' | 'MONTH' | 'YEAR'>('ALL');
  const [sortBy, setSortBy] = React.useState<SortField>('openDate');
  const [sortDir, setSortDir] = React.useState<SortDir>('desc');
  const [loading, setLoading] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TradeWithValues | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [searchInputRef, setSearchInputRef] = React.useState<HTMLInputElement | null>(null);

  // === Refresh ===
  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const dateRange2 = (() => {
        if (dateRange === 'ALL') return {};
        const now = new Date();
        const from = new Date(now);
        if (dateRange === 'WEEK') from.setDate(now.getDate() - 7);
        else if (dateRange === 'MONTH') from.setMonth(now.getMonth() - 1);
        else if (dateRange === 'YEAR') from.setFullYear(now.getFullYear() - 1);
        return { dateFrom: from, dateTo: now };
      })();

      const result = await listTrades({
        search: search || undefined,
        direction: direction === 'ALL' ? null : direction,
        dateFrom: dateRange2.dateFrom ?? null,
        dateTo: dateRange2.dateTo ?? null,
        sortBy,
        sortDir,
        page: 1,
        pageSize: PAGE_SIZE,
      });
      setTrades(result.trades);
      setTotal(result.total);
    } catch (e) {
      toast.error('Failed to load trades');
    } finally {
      setLoading(false);
    }
  }, [search, direction, dateRange, sortBy, sortDir]);

  // === Refresh on filter changes ===
  React.useEffect(() => {
    const t = setTimeout(() => {
      refresh();
    }, 250);
    return () => clearTimeout(t);
  }, [refresh]);

  // === Refresh fields list periodically (in case user added one in another tab) ===
  React.useEffect(() => {
    const t = setInterval(async () => {
      try {
        const rows = await getFields();
        setFields(
          rows.map((f) => ({
            id: f.id,
            key: f.key,
            name: f.name,
            type: f.type,
            required: f.required,
            validation: (f.validation as DynamicFieldDefinition['validation']) ?? null,
            options: f.options.map((o) => ({ label: o.label, value: o.value })),
          })),
        );
      } catch {
        /* ignore */
      }
    }, 30_000);
    return () => clearInterval(t);
  }, []);

  // === Stats from current list ===
  const stats = React.useMemo(() => {
    const closed = trades.filter((t) => t.pnl != null);
    const wins = closed.filter((t) => (t.pnl ?? 0) > 0).length;
    const losses = closed.filter((t) => (t.pnl ?? 0) < 0).length;
    const totalPnl = closed.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
    const grossProfit = closed
      .filter((t) => (t.pnl ?? 0) > 0)
      .reduce((s, t) => s + (t.pnl ?? 0), 0);
    const grossLoss = Math.abs(
      closed.filter((t) => (t.pnl ?? 0) < 0).reduce((s, t) => s + (t.pnl ?? 0), 0),
    );
    const profitFactor =
      grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;
    const winRate = closed.length > 0 ? wins / closed.length : 0;

    // Equity curve from sorted trades
    const sorted = [...closed].sort(
      (a, b) => new Date(a.openDate).getTime() - new Date(b.openDate).getTime(),
    );
    let cum = 0;
    const equityCurve: number[] = [];
    for (const t of sorted) {
      cum += t.pnl ?? 0;
      equityCurve.push(cum);
    }

    return { totalPnl, winRate, profitFactor, wins, losses, equityCurve };
  }, [trades]);

  // === Keyboard shortcuts ===
  useKeyboardShortcut('n', () => {
    setEditing(null);
    setDialogOpen(true);
  });
  useKeyboardShortcut('/', () => {
    searchInputRef?.focus();
  });
  useKeyboardShortcut('escape', () => {
    if (dialogOpen) setDialogOpen(false);
    else if (search) setSearch('');
  });

  // === Handlers ===
  async function handleSubmit(input: Parameters<typeof createTrade>[0]) {
    setSubmitting(true);
    try {
      if (editing) {
        await updateTrade(editing.id, input);
        toast.success('Trade updated');
      } else {
        await createTrade(input);
        toast.success('Trade logged');
      }
      setDialogOpen(false);
      setEditing(null);
      refresh();
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save trade');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(t: TradeWithValues) {
    if (!confirm(`Delete ${t.symbol} ${t.direction}? This cannot be undone.`)) return;
    try {
      await deleteTrade(t.id);
      toast.success('Trade deleted');
      refresh();
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete');
    }
  }

  function openEdit(t: TradeWithValues) {
    setEditing(t);
    setDialogOpen(true);
  }

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  const showEmptyState = !loading && trades.length === 0 && total === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Trade journal</h1>
          <p className="text-sm text-foreground-muted">
            {total.toLocaleString()} trade{total === 1 ? '' : 's'} total
            {search || direction !== 'ALL' || dateRange !== 'ALL' ? ' (filtered)' : ''}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => searchInputRef?.focus()}>
            <Search />
            Search
            <kbd className="ml-1 font-mono text-[10px] text-foreground-subtle">/</kbd>
          </Button>
          <Button onClick={openCreate}>
            <Plus />
            New trade
            <kbd className="ml-1 font-mono text-[10px] opacity-70">N</kbd>
          </Button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Net P&L"
          value={
            stats.totalPnl >= 0
              ? `+${formatCurrency(stats.totalPnl)}`
              : `-${formatCurrency(Math.abs(stats.totalPnl))}`
          }
          delta={
            stats.totalPnl > 0
              ? { value: 'Profit', direction: 'up' }
              : stats.totalPnl < 0
              ? { value: 'Loss', direction: 'down' }
              : { value: '—', direction: 'flat' }
          }
          tone={stats.totalPnl > 0 ? 'profit' : stats.totalPnl < 0 ? 'loss' : 'neutral'}
          icon={stats.totalPnl >= 0 ? <TrendingUp /> : <TrendingDown />}
          sparkline={
            stats.equityCurve.length > 1 ? (
              <Sparkline
                data={stats.equityCurve}
                tone={stats.totalPnl >= 0 ? 'profit' : 'loss'}
              />
            ) : undefined
          }
        />
        <StatCard
          label="Win Rate"
          value={`${(stats.winRate * 100).toFixed(1)}%`}
          delta={{ value: `${stats.wins}W / ${stats.losses}L`, direction: 'flat' }}
        />
        <StatCard
          label="Profit Factor"
          value={
            stats.profitFactor === Infinity
              ? '∞'
              : stats.profitFactor.toFixed(2)
          }
          delta={{ value: 'closed', direction: 'flat' }}
        />
        <StatCard
          label="Open / Closed"
          value={`${trades.length - (stats.wins + stats.losses)}/${stats.wins + stats.losses}`}
          delta={{ value: 'of shown', direction: 'flat' }}
          icon={<Calendar />}
        />
      </div>

      {/* Filters bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
            <Input
              ref={setSearchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symbol, notes…"
              className="pl-9"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-foreground-subtle hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Filter className="size-4 text-foreground-subtle" />
            <Select
              value={direction}
              onValueChange={(v) => setDirection(v as typeof direction)}
            >
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All</SelectItem>
                <SelectItem value="LONG">Long</SelectItem>
                <SelectItem value="SHORT">Short</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={dateRange}
              onValueChange={(v) => setDateRange(v as typeof dateRange)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All time</SelectItem>
                <SelectItem value="WEEK">Last 7 days</SelectItem>
                <SelectItem value="MONTH">Last 30 days</SelectItem>
                <SelectItem value="YEAR">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table or empty state */}
      {showEmptyState ? (
        <EmptyState
          icon={<Plus className="size-5" />}
          title="No trades yet"
          description="Log your first trade to start building your journal. Your custom fields will appear on every trade form."
          action={
            <Button onClick={openCreate}>
              <Plus />
              Log your first trade
            </Button>
          }
        />
      ) : (
        <TradesTable
          trades={trades}
          fields={fields}
          sortBy={sortBy}
          sortDir={sortDir}
          onSortChange={(f, d) => {
            setSortBy(f);
            setSortDir(d);
          }}
          onEdit={openEdit}
          onDelete={handleDelete}
          loading={loading}
        />
      )}

      {/* Footer hint */}
      <div className="flex items-center justify-between text-xs text-foreground-subtle">
        <div className="flex items-center gap-3">
          <span>Showing {trades.length} of {total.toLocaleString()}</span>
          {(search || direction !== 'ALL' || dateRange !== 'ALL') && (
            <Button variant="link" size="sm" onClick={() => {
              setSearch('');
              setDirection('ALL');
              setDateRange('ALL');
            }}>
              Clear filters
            </Button>
          )}
        </div>
        <div className="hidden gap-2 sm:flex">
          <span><kbd className="font-mono">N</kbd> new trade</span>
          <span><kbd className="font-mono">/</kbd> search</span>
          <span><kbd className="font-mono">Esc</kbd> close</span>
        </div>
      </div>

      {/* Trade dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
      >
        <DialogContent size="xl" className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit trade' : 'New trade'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Update this trade and its custom field values.'
                : 'Record a trade in your journal. Custom fields appear below.'}
            </DialogDescription>
          </DialogHeader>
          <TradeForm
            initial={editing ?? undefined}
            fields={fields}
            submitting={submitting}
            onSubmit={handleSubmit}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
