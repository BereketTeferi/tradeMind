'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, X, Download, Trash2, ImageIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogClose,
  Button,
  Badge,
  Spinner,
} from '@/components/ui';
import { cn } from '@/lib/utils';

export interface Screenshot {
  id: string;
  kind: 'ENTRY' | 'EXIT' | 'OTHER';
  originalName: string;
  size: number;
  originalSize: number;
  width: number | null;
  height: number | null;
  storageKey: string;
  caption: string | null;
  createdAt: string | Date;
  url: string;
}

interface ScreenshotGalleryProps {
  tradeId: string;
  screenshots: Screenshot[];
  onChange: () => void;
  loading?: boolean;
}

export function ScreenshotGallery({
  tradeId,
  screenshots,
  onChange,
  loading,
}: ScreenshotGalleryProps) {
  const [viewing, setViewing] = React.useState<Screenshot | null>(null);
  const [deleting, setDeleting] = React.useState<string | null>(null);

  async function handleDelete(s: Screenshot) {
    if (!confirm(`Delete "${s.originalName}"? This cannot be undone.`)) return;
    setDeleting(s.id);
    try {
      const res = await fetch(`/api/trades/${tradeId}/screenshots/${s.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Delete failed');
      }
      toast.success('Screenshot deleted');
      onChange();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeleting(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-foreground-muted">
        <Spinner /> Loading screenshots…
      </div>
    );
  }

  if (screenshots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card/30 py-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-md bg-muted text-foreground-muted">
          <ImageIcon className="size-5" />
        </div>
        <p className="text-sm text-foreground-muted">No screenshots yet</p>
        <p className="text-xs text-foreground-subtle">
          Drop entry/exit charts above to attach them to this trade.
        </p>
      </div>
    );
  }

  // Group by kind for clearer presentation
  const grouped = {
    ENTRY: screenshots.filter((s) => s.kind === 'ENTRY'),
    EXIT: screenshots.filter((s) => s.kind === 'EXIT'),
    OTHER: screenshots.filter((s) => s.kind === 'OTHER'),
  };

  return (
    <div className="space-y-3">
      {(['ENTRY', 'EXIT', 'OTHER'] as const).map((kind) => {
        const list = grouped[kind];
        if (list.length === 0) return null;
        return (
          <div key={kind} className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  kind === 'ENTRY' ? 'profit' : kind === 'EXIT' ? 'loss' : 'secondary'
                }
              >
                {kind}
              </Badge>
              <span className="text-xs text-foreground-subtle">
                {list.length} image{list.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {list.map((s) => (
                <ScreenshotThumb
                  key={s.id}
                  screenshot={s}
                  onView={() => setViewing(s)}
                  onDelete={() => handleDelete(s)}
                  deleting={deleting === s.id}
                />
              ))}
            </div>
          </div>
        );
      })}

      <ScreenshotViewer
        screenshot={viewing}
        all={screenshots}
        onClose={() => setViewing(null)}
        onNavigate={setViewing}
        onDelete={async (s) => {
          await handleDelete(s);
          setViewing(null);
        }}
      />
    </div>
  );
}

// === Thumbnail ===============================================================

function ScreenshotThumb({
  screenshot,
  onView,
  onDelete,
  deleting,
}: {
  screenshot: Screenshot;
  onView: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const compressionPct =
    screenshot.originalSize > 0
      ? Math.round((1 - screenshot.size / screenshot.originalSize) * 100)
      : 0;

  return (
    <div className="group relative aspect-video overflow-hidden rounded-md border border-border bg-card">
      <button
        type="button"
        onClick={onView}
        className="block size-full"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={screenshot.url}
          alt={screenshot.originalName}
          className="size-full object-cover transition-transform group-hover:scale-105"
        />
      </button>
      <button
        type="button"
        onClick={onDelete}
        disabled={deleting}
        className="absolute right-1.5 top-1.5 rounded-md bg-background/80 p-1.5 text-foreground-muted opacity-0 backdrop-blur transition-opacity hover:text-loss group-hover:opacity-100"
        aria-label="Delete"
      >
        {deleting ? <Spinner className="size-3" /> : <Trash2 className="size-3" />}
      </button>
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2">
        <p className="truncate text-[11px] font-medium text-white">
          {screenshot.originalName}
        </p>
        <p className="font-mono text-[10px] text-white/70">
          {(screenshot.size / 1024).toFixed(0)} KB
          {compressionPct > 5 && (
            <span className="ml-1 text-profit">−{compressionPct}%</span>
          )}
        </p>
      </div>
    </div>
  );
}

// === Full-screen viewer ======================================================

function ScreenshotViewer({
  screenshot,
  all,
  onClose,
  onNavigate,
  onDelete,
}: {
  screenshot: Screenshot | null;
  all: Screenshot[];
  onClose: () => void;
  onNavigate: (s: Screenshot) => void;
  onDelete: (s: Screenshot) => Promise<void>;
}) {
  const idx = screenshot ? all.findIndex((s) => s.id === screenshot.id) : -1;
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;

  // Keyboard navigation within viewer
  React.useEffect(() => {
    if (!screenshot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && prev) onNavigate(prev);
      else if (e.key === 'ArrowRight' && next) onNavigate(next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screenshot, prev, next, onNavigate]);

  if (!screenshot) return null;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        size="xl"
        className={cn(
          'max-w-[95vw] gap-2 border-border bg-background-elevated/95 p-3 backdrop-blur-2xl',
        )}
      >
        <div className="flex items-center justify-between gap-2 px-2 pt-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {screenshot.originalName}
            </p>
            <p className="text-xs text-foreground-subtle">
              {idx + 1} of {all.length} · {(screenshot.size / 1024).toFixed(0)} KB
            </p>
          </div>
          <div className="flex items-center gap-1">
            <a
              href={screenshot.url}
              download={screenshot.originalName}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-card-hover hover:text-foreground"
              aria-label="Download"
            >
              <Download className="size-4" />
            </a>
            <button
              type="button"
              onClick={() => onDelete(screenshot)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-loss-subtle hover:text-loss"
              aria-label="Delete"
            >
              <Trash2 className="size-4" />
            </button>
            <DialogClose asChild>
              <button
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-card-hover hover:text-foreground"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </DialogClose>
          </div>
        </div>

        <div className="relative flex items-center justify-center overflow-hidden rounded-md bg-black/40">
          {prev && (
            <button
              type="button"
              onClick={() => onNavigate(prev)}
              className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-background/80 p-2 text-foreground-muted backdrop-blur hover:text-foreground"
              aria-label="Previous"
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={screenshot.url}
            alt={screenshot.originalName}
            className="max-h-[80vh] w-full object-contain"
          />
          {next && (
            <button
              type="button"
              onClick={() => onNavigate(next)}
              className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-background/80 p-2 text-foreground-muted backdrop-blur hover:text-foreground"
              aria-label="Next"
            >
              <ChevronRight className="size-5" />
            </button>
          )}
        </div>

        <div className="px-2 pb-2 text-center text-xs text-foreground-subtle">
          Use <kbd className="font-mono">←</kbd> / <kbd className="font-mono">→</kbd> to navigate · <kbd className="font-mono">Esc</kbd> to close
        </div>
      </DialogContent>
    </Dialog>
  );
}
