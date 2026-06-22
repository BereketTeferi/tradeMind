'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpRight, ArrowDownRight, Save, X, Image as ImageIcon } from 'lucide-react';
import {
  Button,
  Input,
  Label,
  Textarea,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Separator,
  Badge,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { DynamicFieldForm, type DynamicFieldDefinition } from '@/components/fields/dynamic-field-renderer';
import {
  type TradeFormInput,
  type TradeWithValues,
} from '@/lib/actions/trades';
import { computeAll } from '@/lib/trade-calculations';
import { ScreenshotUploader } from './screenshot-uploader';
import {
  ScreenshotGallery,
  type Screenshot,
} from './screenshot-gallery';

const formSchema = z.object({
  symbol: z.string().trim().min(1, 'Required').max(32),
  direction: z.enum(['LONG', 'SHORT']),
  quantity: z.coerce.number().positive('Must be > 0').max(1_000_000),
  entryPrice: z.coerce.number().nullable(),
  exitPrice: z.coerce.number().nullable(),
  stopLoss: z.coerce.number().nullable(),
  takeProfit: z.coerce.number().nullable(),
  openDate: z.string().min(1, 'Required'),
  closeDate: z.string().nullable(),
  notes: z.string().max(2000).nullable(),
  customValues: z.record(z.string(), z.unknown()).default({}),
});

type FormValues = z.infer<typeof formSchema>;

interface TradeFormProps {
  initial?: TradeWithValues;
  fields: DynamicFieldDefinition[];
  submitting?: boolean;
  onSubmit: (data: TradeFormInput) => Promise<void>;
  onCancel?: () => void;
}

export function TradeForm({ initial, fields, submitting, onSubmit, onCancel }: TradeFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: toFormValues(initial),
  });

  const { register, handleSubmit, watch, setValue, formState } = form;
  const { errors } = formState;

  const values = watch();

  // Convert + compute live P&L preview
  const calc = React.useMemo(() => {
    return computeAll({
      direction: values.direction,
      quantity: Number(values.quantity) || 0,
      entryPrice: parseNum(values.entryPrice),
      exitPrice: parseNum(values.exitPrice),
      stopLoss: parseNum(values.stopLoss),
      takeProfit: parseNum(values.takeProfit),
      openDate: values.openDate ? new Date(values.openDate) : null,
      closeDate: values.closeDate ? new Date(values.closeDate) : null,
    });
  }, [
    values.direction,
    values.quantity,
    values.entryPrice,
    values.exitPrice,
    values.stopLoss,
    values.takeProfit,
    values.openDate,
    values.closeDate,
  ]);

  async function submit(v: FormValues) {
    const data: TradeFormInput = {
      symbol: v.symbol,
      direction: v.direction,
      quantity: Number(v.quantity),
      entryPrice: parseNum(v.entryPrice),
      exitPrice: parseNum(v.exitPrice),
      stopLoss: parseNum(v.stopLoss),
      takeProfit: parseNum(v.takeProfit),
      openDate: v.openDate ? new Date(v.openDate) : null,
      closeDate: v.closeDate ? new Date(v.closeDate) : null,
      notes: v.notes ?? null,
      customValues: v.customValues,
    } as TradeFormInput;
    await onSubmit(data);
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6">
      {/* === Standard fields === */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Trade details</CardTitle>
              <CardDescription>The essentials of the trade</CardDescription>
            </div>
            <PnlPreview pnl={calc.pnl} rr={calc.riskReward} direction={values.direction} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="symbol">Symbol</Label>
              <Input
                id="symbol"
                placeholder="EURUSD"
                {...register('symbol')}
                error={errors.symbol?.message}
                className="uppercase font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="direction">Direction</Label>
              <Select
                value={values.direction}
                onValueChange={(v) =>
                  setValue('direction', v as 'LONG' | 'SHORT', { shouldValidate: true })
                }
              >
                <SelectTrigger id="direction">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LONG">
                    <span className="inline-flex items-center gap-2">
                      <ArrowUpRight className="size-3.5 text-profit" /> Long
                    </span>
                  </SelectItem>
                  <SelectItem value="SHORT">
                    <span className="inline-flex items-center gap-2">
                      <ArrowDownRight className="size-3.5 text-loss" /> Short
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quantity">
                Quantity
                <span className="ml-1 text-foreground-subtle">(lots / shares)</span>
              </Label>
              <Input
                id="quantity"
                type="number"
                step="any"
                {...register('quantity')}
                error={errors.quantity?.message}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="entryPrice">Entry price</Label>
              <Input
                id="entryPrice"
                type="number"
                step="any"
                {...register('entryPrice')}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exitPrice">Exit price</Label>
              <Input
                id="exitPrice"
                type="number"
                step="any"
                {...register('exitPrice')}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stopLoss">Stop loss</Label>
              <Input
                id="stopLoss"
                type="number"
                step="any"
                {...register('stopLoss')}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="takeProfit">Take profit</Label>
              <Input
                id="takeProfit"
                type="number"
                step="any"
                {...register('takeProfit')}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="openDate">Open date</Label>
              <Input
                id="openDate"
                type="datetime-local"
                {...register('openDate')}
                error={errors.openDate?.message}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="closeDate">Close date</Label>
              <Input
                id="closeDate"
                type="datetime-local"
                {...register('closeDate')}
                className="font-mono"
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              rows={3}
              placeholder="What did you observe? Why did you take the trade?"
              {...register('notes')}
            />
          </div>
        </CardContent>
      </Card>

      {/* === Custom fields === */}
      {fields.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Custom fields</CardTitle>
                <CardDescription>From your Dynamic Field Engine</CardDescription>
              </div>
              <Badge variant="default">{fields.length}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <DynamicFieldForm
              fields={fields}
              values={(values.customValues ?? {}) as Record<string, unknown>}
              onChange={(v) => setValue('customValues', v)}
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            />
          </CardContent>
        </Card>
      )}

      {/* === Screenshots (edit mode only) === */}
      {initial && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="size-4" />
                  Screenshots
                </CardTitle>
                <CardDescription>Chart snapshots for entry, exit, and additional context</CardDescription>
              </div>
              <Badge variant="secondary">Drag &amp; drop</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ScreenshotSection tradeId={initial.id} />
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            <X />
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          <Save />
          {initial ? 'Save changes' : 'Save trade'}
        </Button>
      </div>
    </form>
  );
}

function PnlPreview({
  pnl,
  rr,
  direction,
}: {
  pnl: number | null;
  rr: number | null;
  direction: 'LONG' | 'SHORT';
}) {
  const tone =
    pnl == null
      ? 'bg-muted text-foreground-muted'
      : pnl > 0
      ? 'bg-profit-subtle text-profit'
      : pnl < 0
      ? 'bg-loss-subtle text-loss'
      : 'bg-muted text-foreground-muted';

  return (
    <div className="flex items-center gap-2">
      <Badge
        variant={direction === 'LONG' ? 'profit' : 'loss'}
        className="font-mono"
      >
        {direction}
      </Badge>
      <div
        className={cn(
          'rounded-md px-2.5 py-1 font-mono text-xs tabular-nums',
          tone,
        )}
      >
        P&amp;L: {pnl == null ? '—' : (pnl >= 0 ? '+' : '') + pnl.toFixed(2)}
      </div>
      <div className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs tabular-nums text-foreground-muted">
        RR: {rr == null ? '—' : rr.toFixed(2)}
      </div>
    </div>
  );
}

// === Helpers =================================================================

function parseNum(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function toFormValues(initial?: TradeWithValues): FormValues {
  if (!initial) {
    return {
      symbol: '',
      direction: 'LONG',
      quantity: 1,
      entryPrice: null as unknown as number, // form expects undefined for empty
      exitPrice: null as unknown as number,
      stopLoss: null as unknown as number,
      takeProfit: null as unknown as number,
      openDate: new Date().toISOString().slice(0, 16),
      closeDate: null as unknown as string,
      notes: '',
      customValues: {},
    };
  }

  const customValues: Record<string, unknown> = {};
  for (const v of initial.values) {
    const f = v.field;
    switch (f.type) {
      case 'TEXT':
      case 'SELECT':
        customValues[f.key] = v.textValue;
        break;
      case 'NUMBER':
        customValues[f.key] = v.numberValue;
        break;
      case 'DATE':
        customValues[f.key] = v.dateValue ? v.dateValue.toISOString().slice(0, 10) : null;
        break;
      case 'BOOLEAN':
        customValues[f.key] = v.booleanValue;
        break;
      case 'RATING':
        customValues[f.key] = v.ratingValue;
        break;
      case 'MULTI_SELECT':
        customValues[f.key] = v.multiSelectValue ?? [];
        break;
    }
  }

  return {
    symbol: initial.symbol,
    direction: initial.direction,
    quantity: initial.quantity,
    entryPrice: initial.entryPrice as unknown as number,
    exitPrice: initial.exitPrice as unknown as number,
    stopLoss: initial.stopLoss as unknown as number,
    takeProfit: initial.takeProfit as unknown as number,
    openDate: initial.openDate.toISOString().slice(0, 16),
    closeDate: initial.closeDate ? initial.closeDate.toISOString().slice(0, 16) : (null as unknown as string),
    notes: initial.notes ?? '',
    customValues,
  };
}

// === Screenshots sub-section ================================================

function ScreenshotSection({ tradeId }: { tradeId: string }) {
  const [activeKind, setActiveKind] = React.useState<'ENTRY' | 'EXIT' | 'OTHER'>('ENTRY');
  const [screenshots, setScreenshots] = React.useState<Screenshot[]>([]);
  const [loading, setLoading] = React.useState(false);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/trades/${tradeId}/screenshots`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      setScreenshots(data.screenshots);
    } catch {
      // Silent — UI shows empty state
    } finally {
      setLoading(false);
    }
  }, [tradeId]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="space-y-4">
      <Tabs value={activeKind} onValueChange={(v) => setActiveKind(v as typeof activeKind)}>
        <TabsList>
          <TabsTrigger value="ENTRY">Entry</TabsTrigger>
          <TabsTrigger value="EXIT">Exit</TabsTrigger>
          <TabsTrigger value="OTHER">Additional</TabsTrigger>
        </TabsList>

        <TabsContent value={activeKind}>
          <ScreenshotUploader
            tradeId={tradeId}
            kind={activeKind}
            onUploaded={refresh}
          />
        </TabsContent>
      </Tabs>

      <Separator />

      <div>
        <Label>Existing screenshots</Label>
        <div className="mt-2">
          <ScreenshotGallery
            tradeId={tradeId}
            screenshots={screenshots}
            onChange={refresh}
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}
