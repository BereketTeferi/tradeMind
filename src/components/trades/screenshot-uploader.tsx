'use client';

import * as React from 'react';
import imageCompression from 'browser-image-compression';
import { Upload, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui';

interface PendingFile {
  id: string;
  file: File;
  compressedSize: number;
  preview: string;
}

interface ScreenshotUploaderProps {
  tradeId: string;
  kind: 'ENTRY' | 'EXIT' | 'OTHER';
  disabled?: boolean;
  onUploaded: () => void;
  className?: string;
}

const COMPRESSION_OPTIONS = {
  maxSizeMB: 1.5,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  initialQuality: 0.85,
  fileType: 'image/webp' as const,
};

const ACCEPT_MIME = 'image/jpeg,image/png,image/webp';

export function ScreenshotUploader({
  tradeId,
  kind,
  disabled,
  onUploaded,
  className,
}: ScreenshotUploaderProps) {
  const [dragOver, setDragOver] = React.useState(false);
  const [pending, setPending] = React.useState<PendingFile[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // === Drag & drop handlers =================================================

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setDragOver(true);
  };
  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      toast.error('No images found in the drop');
      return;
    }
    void handleFiles(files);
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length) void handleFiles(files);
    e.target.value = '';
  };

  // === Compress + queue =====================================================

  async function handleFiles(files: File[]) {
    const next: PendingFile[] = [];
    for (const file of files) {
      try {
        const compressed = await imageCompression(file, COMPRESSION_OPTIONS);
        const compressedSize = compressed.size;
        next.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file: compressed,
          compressedSize,
          preview: URL.createObjectURL(compressed),
        });
      } catch (e) {
        toast.error(`Failed to compress "${file.name}"`);
        console.error(e);
      }
    }
    setPending((p) => [...p, ...next]);
  }

  const removePending = (id: string) => {
    setPending((p) => {
      const item = p.find((x) => x.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return p.filter((x) => x.id !== id);
    });
  };

  // === Upload all pending ===================================================

  async function uploadAll() {
    if (pending.length === 0 || uploading) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('kind', kind);
      for (const p of pending) {
        fd.append('files', p.file, p.file.name);
      }
      const res = await fetch(`/api/trades/${tradeId}/screenshots`, {
        method: 'POST',
        body: fd,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Upload failed (${res.status})`);
      }
      const data = await res.json();
      // Cleanup previews
      for (const p of pending) URL.revokeObjectURL(p.preview);
      setPending([]);
      toast.success(`Uploaded ${data.created.length} screenshot${data.created.length === 1 ? '' : 's'}`);
      onUploaded();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  // === Render ===============================================================

  return (
    <div className={cn('space-y-3', className)}>
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={disabled ? -1 : 0}
        className={cn(
          'relative flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card/30 px-6 py-8 text-center transition-all cursor-pointer',
          'hover:border-border-strong hover:bg-card-hover',
          dragOver && 'border-primary bg-primary/5 shadow-glow-blue/30',
          disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_MIME}
          multiple
          onChange={onFileInputChange}
          disabled={disabled}
          className="hidden"
        />
        <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          {uploading ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <Upload className="size-5" />
          )}
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            {dragOver ? 'Drop to upload' : 'Drop images or click to browse'}
          </p>
          <p className="text-xs text-foreground-muted">
            JPEG, PNG, or WebP · Compressed to ~1.5MB max · Up to 1920px
          </p>
        </div>
      </div>

      {pending.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground-muted">
              {pending.length} ready to upload
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPending([])}
                disabled={uploading}
              >
                Clear
              </Button>
              <Button size="sm" onClick={uploadAll} loading={uploading}>
                Upload {pending.length}
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {pending.map((p) => (
              <div
                key={p.id}
                className="group relative aspect-square overflow-hidden rounded-md border border-border bg-card"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.preview}
                  alt={p.file.name}
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePending(p.id)}
                  className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-foreground-muted opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                  aria-label="Remove"
                >
                  <X className="size-3" />
                </button>
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-1.5">
                  <p className="truncate text-[10px] font-mono text-white">
                    {(p.compressedSize / 1024).toFixed(0)} KB
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
