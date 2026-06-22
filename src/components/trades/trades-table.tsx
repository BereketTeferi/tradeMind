'use client';

import * as React from 'react';
import { ArrowUp, ArrowDown, MoreHorizontal, Pencil, Trash2, ArrowUpRight, ArrowDownRight, ImageIcon } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui';
import { DynamicFieldDisplay, type DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';
import { formatDuration, formatPrice } from '@/lib/trade-calculations';
import { cn } from '@/lib/utils';
import type { TradeWithValues, SortField, SortDir } from '@/lib/actions/trades';

interface TradesTableProps {
  trades: TradeWithValues[];
  fields: DynamicFieldDefinition[];
  sortBy: SortField;
  sortDir: SortDir;
  onSortChange: (sortBy: SortField, sortDir: SortDir) => void;
  onEdit: (trade: TradeWithValues) => void;
  onDelete: (trade: TradeWithValues) => void;
  loading?: boolean;
}

export function TradesTable({
  trades,
  fields,
  sortBy,
  sortDir,
  onSortChange,
  onEdit,
  onDelete,
  loading,
}: TradesTableProps) {
  // Show first 3 custom fields as extra columns.
  const extraColumns = fields.slice(0, 3);

  const handleSort = (col: SortField) => {
    if (sortBy === col) {
      onSortChange(col, sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(col, col === 'openDate' ? 'desc' : 'desc');
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <SortableHead
              label="Date"
              field="openDate"
              current={sortBy}
              dir={sortDir}
              onSort={handleSort}
              className="w-[140px]"
            />
            <SortableHead
              label="Symbol"
              field="symbol"
              current={sortBy}
              dir={sortDir}
              onSort={handleSort}
              className="w-[110px]"
            />
            <TableHead>Direction</TableHead>
            <TableHead className="text-right">Qty</TableHead>
            <TableHead className="text-right">Entry</TableHead>
            <TableHead className="text-right">Exit</TableHead>
            <SortableHead
              label="RR"
              field="rr"
              current={sortBy}
              dir={sortDir}
              onSort={handleSort}
              className="text-right w-[80px]"
              align="right"
            />
            <SortableHead
              label="P&L"
              field="pnl"
              current={sortBy}
              dir={sortDir}
              onSort={handleSort}
              className="text-right w-[120px]"
              align="right"
            />
            <TableHead>Duration</TableHead>
            <TableHead className="w-10" />
            {extraColumns.map((f) => (
              <TableHead key={f.id}>{f.name}</TableHead>
            ))}
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {Array.from({ length: 9 + extraColumns.length }).map((_, j) => (
                  <TableCell key={j}>
                    <div className="h-4 w-full animate-pulse rounded bg-muted/60" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : trades.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9 + extraColumns.length} className="h-24 text-center text-foreground-muted">
                No trades match your filters.
              </TableCell>
            </TableRow>
          ) : (
            trades.map((t) => {
              const valueMap = new Map(t.values.map((v) => [v.field.key, v]));
              return (
                <TableRow
                  key={t.id}
                  onClick={() => onEdit(t)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-mono text-xs">
                    {t.openDate.toLocaleString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono font-medium tracking-wide">{t.symbol}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.direction === 'LONG' ? 'profit' : 'loss'}>
                      {t.direction === 'LONG' ? (
                        <ArrowUpRight className="size-3" />
                      ) : (
                        <ArrowDownRight className="size-3" />
                      )}
                      {t.direction}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {t.quantity}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatPrice(t.entryPrice)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatPrice(t.exitPrice)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-foreground-muted">
                    {t.riskReward != null ? t.riskReward.toFixed(2) : '—'}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right font-mono tabular-nums',
                      t.pnl == null && 'text-foreground-muted',
                      t.pnl != null && t.pnl > 0 && 'text-profit',
                      t.pnl != null && t.pnl < 0 && 'text-loss',
                    )}
                  >
                    {t.pnl == null ? '—' : (t.pnl >= 0 ? '+$' : '-$') + Math.abs(t.pnl).toFixed(2)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-foreground-muted">
                    {formatDuration(t.duration)}
                  </TableCell>
                  <TableCell className="w-10">
                    {t._count.screenshots > 0 ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                        title={`${t._count.screenshots} screenshot${t._count.screenshots === 1 ? '' : 's'}`}
                      >
                        <ImageIcon className="size-3" />
                        {t._count.screenshots}
                      </span>
                    ) : null}
                  </TableCell>
                  {extraColumns.map((f) => {
                    const valueRow = valueMap.get(f.key);
                    const value = valueRow ? extractValue(valueRow, f.type) : undefined;
                    const fd: DynamicFieldDefinition = {
                      ...f,
                      options: valueRow?.field.options ?? f.options,
                    };
                    return (
                      <TableCell key={f.id} className="text-sm">
                        <DynamicFieldDisplay field={fd} value={value} />
                      </TableCell>
                    );
                  })}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(t)}>
                          <Pencil />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          destructive
                          onClick={() => onDelete(t)}
                        >
                          <Trash2 />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

// === Helpers =================================================================

function SortableHead({
  label,
  field,
  current,
  dir,
  onSort,
  align = 'left',
  className,
}: {
  label: string;
  field: SortField;
  current: SortField;
  dir: SortDir;
  onSort: (f: SortField) => void;
  align?: 'left' | 'right';
  className?: string;
}) {
  const isActive = current === field;
  return (
    <TableHead className={className}>
      <button
        onClick={() => onSort(field)}
        className={cn(
          'inline-flex items-center gap-1 transition-colors hover:text-foreground',
          align === 'right' && 'flex-row-reverse',
          isActive && 'text-foreground',
        )}
      >
        {label}
        {isActive ? (
          dir === 'asc' ? (
            <ArrowUp className="size-3" />
          ) : (
            <ArrowDown className="size-3" />
          )
        ) : null}
      </button>
    </TableHead>
  );
}

function extractValue(v: {
  textValue: string | null;
  numberValue: number | null;
  dateValue: Date | null;
  booleanValue: boolean | null;
  ratingValue: number | null;
  multiSelectValue: string[];
}, type: DynamicFieldDefinition['type']): unknown {
  switch (type) {
    case 'TEXT':
    case 'SELECT':
      return v.textValue;
    case 'NUMBER':
      return v.numberValue;
    case 'DATE':
      return v.dateValue;
    case 'BOOLEAN':
      return v.booleanValue;
    case 'RATING':
      return v.ratingValue;
    case 'MULTI_SELECT':
      return v.multiSelectValue;
  }
}
