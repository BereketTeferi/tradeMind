'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Upload,
  FileSpreadsheet,
  Check,
  X,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  History,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Badge,
  Input,
  Label,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  previewCsv,
  confirmImport,
  updateMapping,
  listImportHistory,
} from '@/lib/actions/imports';
import type { ImportFormat, ImportStatus } from '@prisma/client';

type Step = 'upload' | 'preview' | 'mapping' | 'result';

interface PreviewData {
  batchId: string;
  fileName: string;
  headers: string[];
  sample: Array<{
    symbol: string;
    direction: 'LONG' | 'SHORT';
    quantity: number;
    entryPrice: number | null;
    exitPrice: number | null;
    openDate: Date | null;
    closeDate: Date | null;
    valid: boolean;
    errors: string[];
  }>;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  inFileDuplicateCount: number;
  detectedMapping: Record<string, string>;
}

interface ResultData {
  imported: number;
  skipped: number;
  failed: number;
  errorCount: number;
}

const TRADE_COLUMNS: Array<{ key: string; label: string; required?: boolean }> = [
  { key: 'symbol', label: 'Symbol', required: true },
  { key: 'direction', label: 'Direction', required: true },
  { key: 'quantity', label: 'Quantity' },
  { key: 'entryPrice', label: 'Entry Price' },
  { key: 'exitPrice', label: 'Exit Price' },
  { key: 'stopLoss', label: 'Stop Loss' },
  { key: 'takeProfit', label: 'Take Profit' },
  { key: 'openDate', label: 'Open Date', required: true },
  { key: 'closeDate', label: 'Close Date' },
  { key: 'notes', label: 'Notes' },
  { key: 'pnl', label: 'P&L (optional override)' },
];

export function ImportWizard() {
  const router = useRouter();
  const [step, setStep] = React.useState<Step>('upload');
  const [content, setContent] = React.useState<string>('');
  const [fileName, setFileName] = React.useState<string>('');
  const [preview, setPreview] = React.useState<PreviewData | null>(null);
  const [mapping, setMapping] = React.useState<Record<string, string>>({});
  const [skipDuplicates, setSkipDuplicates] = React.useState(true);
  const [result, setResult] = React.useState<ResultData | null>(null);
  const [parsing, setParsing] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleFile(file: File) {
    setParsing(true);
    try {
      const text = await file.text();
      setContent(text);
      setFileName(file.name);
      const pv = await previewCsv({ fileName: file.name, content: text });
      setPreview(pv as PreviewData);
      setMapping(pv.detectedMapping);
      setStep('preview');
      toast.success(`Parsed ${pv.totalRows} rows · ${pv.validCount} valid`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to parse file');
    } finally {
      setParsing(false);
    }
  }

  async function handleMappingSubmit() {
    if (!preview) return;
    setSubmitting(true);
    try {
      await updateMapping(preview.batchId, mapping);
      setStep('mapping');
    } catch (e) {
      toast.error('Failed to save mapping');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirm() {
    if (!preview) return;
    setSubmitting(true);
    try {
      const r = await confirmImport({
        batchId: preview.batchId,
        content,
        mapping,
        skipDuplicates,
      });
      setResult(r);
      setStep('result');
      router.refresh();
      toast.success(`Imported ${r.imported} trade${r.imported === 1 ? '' : 's'}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setStep('upload');
    setContent('');
    setFileName('');
    setPreview(null);
    setMapping({});
    setResult(null);
  }

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <div className="flex items-center gap-2 text-xs">
        {(['upload', 'preview', 'mapping', 'result'] as Step[]).map((s, i) => (
          <React.Fragment key={s}>
            <div
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors',
                step === s
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-foreground-muted',
              )}
            >
              <span className="font-mono">{i + 1}</span>
              <span className="capitalize">{s}</span>
            </div>
            {i < 3 && <ArrowRight className="size-3 text-foreground-subtle" />}
          </React.Fragment>
        ))}
      </div>

      {step === 'upload' && (
        <UploadStep onFile={handleFile} loading={parsing} />
      )}
      {step === 'preview' && preview && (
        <PreviewStep
          preview={preview}
          mapping={mapping}
          setMapping={setMapping}
          onBack={() => setStep('upload')}
          onNext={handleMappingSubmit}
          submitting={submitting}
        />
      )}
      {step === 'mapping' && preview && (
        <ConfirmStep
          preview={preview}
          skipDuplicates={skipDuplicates}
          setSkipDuplicates={setSkipDuplicates}
          onBack={() => setStep('preview')}
          onConfirm={handleConfirm}
          submitting={submitting}
        />
      )}
      {step === 'result' && result && preview && (
        <ResultStep result={result} preview={preview} onReset={reset} />
      )}
    </div>
  );
}

// === Steps ===================================================================

function UploadStep({ onFile, loading }: { onFile: (f: File) => void; loading: boolean }) {
  const [drag, setDrag] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      onFile(file);
    } else {
      toast.error('Please drop a .csv file');
    }
  };

  return (
    <Card>
      <CardContent className="p-0">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border px-6 py-16 text-center transition-all',
            drag && 'border-primary bg-primary/5',
            'hover:border-border-strong',
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = '';
            }}
          />
          <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            {loading ? (
              <span className="inline-block size-6 animate-spin rounded-full border-2 border-primary border-r-transparent" />
            ) : (
              <Upload className="size-6" />
            )}
          </div>
          <div>
            <p className="text-base font-medium text-foreground">
              {loading ? 'Parsing…' : drag ? 'Drop your CSV here' : 'Drop CSV or click to browse'}
            </p>
            <p className="mt-1 text-sm text-foreground-muted">
              We support CSV exports from most brokers. MT4/MT5 HTML coming soon.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PreviewStep({
  preview,
  mapping,
  setMapping,
  onBack,
  onNext,
  submitting,
}: {
  preview: PreviewData;
  mapping: Record<string, string>;
  setMapping: (m: Record<string, string>) => void;
  onBack: () => void;
  onNext: () => void;
  submitting: boolean;
}) {
  const unmapped = TRADE_COLUMNS.filter(
    (c) => c.required && !mapping[c.key],
  );

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total rows" value={preview.totalRows.toString()} />
        <Stat label="Valid" value={preview.validCount.toString()} tone="profit" />
        <Stat label="Invalid" value={preview.invalidCount.toString()} tone={preview.invalidCount > 0 ? 'loss' : 'neutral'} />
        <Stat label="In-file dupes" value={preview.inFileDuplicateCount.toString()} tone="neutral" />
      </div>

      {/* Detected mapping */}
      <Card>
        <CardHeader>
          <CardTitle>Auto-detected mapping</CardTitle>
          <CardDescription>
            We matched your CSV columns to Trade fields. Verify before importing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {TRADE_COLUMNS.map((col) => (
              <div key={col.key} className="flex items-center gap-3">
                <Label className="w-32 shrink-0">
                  {col.label}
                  {col.required && <span className="ml-1 text-loss">*</span>}
                </Label>
                <Select
                  value={mapping[col.key] ?? ''}
                  onValueChange={(v) =>
                    setMapping({ ...mapping, [col.key]: v === '__none__' ? '' : v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="— Not mapped —" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— Not mapped —</SelectItem>
                    {preview.headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Sample preview */}
      <Card>
        <CardHeader>
          <CardTitle>Preview (first 5 rows)</CardTitle>
          <CardDescription>How your data will be parsed</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="p-2 text-left text-xs uppercase tracking-wider text-foreground-subtle">Symbol</th>
                  <th className="p-2 text-left text-xs uppercase tracking-wider text-foreground-subtle">Dir</th>
                  <th className="p-2 text-right text-xs uppercase tracking-wider text-foreground-subtle">Qty</th>
                  <th className="p-2 text-right text-xs uppercase tracking-wider text-foreground-subtle">Entry</th>
                  <th className="p-2 text-right text-xs uppercase tracking-wider text-foreground-subtle">Exit</th>
                  <th className="p-2 text-left text-xs uppercase tracking-wider text-foreground-subtle">Open</th>
                  <th className="p-2 text-left text-xs uppercase tracking-wider text-foreground-subtle">Close</th>
                  <th className="p-2 text-left text-xs uppercase tracking-wider text-foreground-subtle">Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.sample.map((row, i) => (
                  <tr key={i} className="border-b border-border/60">
                    <td className="p-2 font-mono">{row.symbol || '—'}</td>
                    <td className="p-2">
                      <Badge variant={row.direction === 'LONG' ? 'profit' : 'loss'}>{row.direction}</Badge>
                    </td>
                    <td className="p-2 text-right font-mono tabular-nums">{row.quantity}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{row.entryPrice ?? '—'}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{row.exitPrice ?? '—'}</td>
                    <td className="p-2 font-mono text-xs">
                      {row.openDate?.toLocaleDateString() ?? '—'}
                    </td>
                    <td className="p-2 font-mono text-xs">
                      {row.closeDate?.toLocaleDateString() ?? '—'}
                    </td>
                    <td className="p-2">
                      {row.valid ? (
                        <Badge variant="profit"><Check className="size-3" /> OK</Badge>
                      ) : (
                        <Badge variant="loss" title={row.errors.join('; ')}>
                          <X className="size-3" /> {row.errors[0] ?? 'Invalid'}
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Back
        </Button>
        <div className="flex items-center gap-3">
          {unmapped.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
              <AlertCircle className="size-3.5 text-loss" />
              Required: {unmapped.map((u) => u.label).join(', ')}
            </div>
          )}
          <Button onClick={onNext} disabled={unmapped.length > 0 || submitting} loading={submitting}>
            Continue
            <ArrowRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

function ConfirmStep({
  preview,
  skipDuplicates,
  setSkipDuplicates,
  onBack,
  onConfirm,
  submitting,
}: {
  preview: PreviewData;
  skipDuplicates: boolean;
  setSkipDuplicates: (v: boolean) => void;
  onBack: () => void;
  onConfirm: () => void;
  submitting: boolean;
}) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Ready to import</CardTitle>
          <CardDescription>
            {preview.validCount} of {preview.totalRows} rows will be imported.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-md border border-border bg-card/40 p-3">
            <div className="space-y-0.5">
              <Label htmlFor="skip-dupes">Skip duplicates</Label>
              <p className="text-xs text-foreground-muted">
                Don't import trades matching an existing symbol + open date + quantity.
              </p>
            </div>
            <Switch
              id="skip-dupes"
              checked={skipDuplicates}
              onCheckedChange={setSkipDuplicates}
            />
          </div>

          <div className="rounded-md border border-border bg-card/40 p-4 text-sm">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Mini label="Total" value={preview.totalRows.toString()} />
              <Mini label="Valid" value={preview.validCount.toString()} tone="profit" />
              <Mini label="Invalid" value={preview.invalidCount.toString()} tone={preview.invalidCount > 0 ? 'loss' : 'neutral'} />
              <Mini label="In-file dupes" value={preview.inFileDuplicateCount.toString()} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Back
        </Button>
        <Button onClick={onConfirm} loading={submitting} size="lg">
          <FileSpreadsheet />
          Import {preview.validCount} trade{preview.validCount === 1 ? '' : 's'}
        </Button>
      </div>
    </div>
  );
}

function ResultStep({
  result,
  preview,
  onReset,
}: {
  result: ResultData;
  preview: PreviewData;
  onReset: () => void;
}) {
  return (
    <div className="space-y-4">
      <Card variant="gradient" className="overflow-hidden">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <Badge variant="profit">Import complete</Badge>
              <h2 className="text-2xl font-semibold">
                {result.imported} trade{result.imported === 1 ? '' : 's'} added
              </h2>
              <p className="text-sm text-foreground-muted">
                From <span className="font-mono">{preview.fileName}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={onReset}>
                Import another
              </Button>
              <Button asChild>
                <a href="/journal">View journal →</a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Imported" value={result.imported.toString()} tone="profit" />
        <Stat label="Skipped" value={result.skipped.toString()} />
        <Stat label="Failed" value={result.failed.toString()} tone={result.failed > 0 ? 'loss' : 'neutral'} />
        <Stat label="Total processed" value={preview.totalRows.toString()} />
      </div>
    </div>
  );
}

// === Helpers =================================================================

function Stat({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: 'profit' | 'loss' | 'neutral' }) {
  const cls = {
    profit: 'text-profit',
    loss: 'text-loss',
    neutral: 'text-foreground',
  }[tone];
  return (
    <div className="rounded-md border border-border bg-card/40 p-3">
      <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">{label}</div>
      <div className={cn('mt-1 font-mono text-xl font-semibold tabular-nums', cls)}>{value}</div>
    </div>
  );
}

function Mini({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: 'profit' | 'loss' | 'neutral' }) {
  const cls = {
    profit: 'text-profit',
    loss: 'text-loss',
    neutral: 'text-foreground',
  }[tone];
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-foreground-subtle">{label}</div>
      <div className={cn('font-mono text-base font-semibold tabular-nums', cls)}>{value}</div>
    </div>
  );
}

// === History =================================================================

export function ImportHistory() {
  const [batches, setBatches] = React.useState<
    Array<{
      id: string;
      format: ImportFormat;
      status: ImportStatus;
      fileName: string;
      totalRows: number;
      importedRows: number;
      skippedRows: number;
      failedRows: number;
      createdAt: Date | string;
      completedAt: Date | string | null;
    }>
  >([]);

  React.useEffect(() => {
    listImportHistory().then(setBatches);
  }, []);

  if (batches.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <History className="mx-auto mb-2 size-5 text-foreground-subtle" />
          <p className="text-sm text-foreground-muted">No imports yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import history</CardTitle>
        <CardDescription>Last {batches.length} imports</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {batches.map((b) => (
          <div
            key={b.id}
            className="flex items-center gap-3 rounded-md border border-border bg-card/40 px-3 py-2 text-sm"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <FileSpreadsheet className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{b.fileName}</div>
              <div className="text-xs text-foreground-subtle">
                {new Date(b.createdAt).toLocaleString()} · {b.importedRows}/{b.totalRows} imported
              </div>
            </div>
            <div className="flex items-center gap-2">
              {b.failedRows > 0 && (
                <Badge variant="loss">{b.failedRows} failed</Badge>
              )}
              {b.skippedRows > 0 && (
                <Badge variant="secondary">{b.skippedRows} skipped</Badge>
              )}
              <Badge variant={b.status === 'COMPLETED' ? 'profit' : 'secondary'}>
                {b.status}
              </Badge>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
