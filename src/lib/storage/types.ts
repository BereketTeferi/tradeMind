// =============================================================================
// TradeMind — Storage abstraction
// =============================================================================
// Single interface for storing trade screenshots. Local filesystem in
// development; swap to S3 / Vercel Blob / R2 in production by changing only
// `src/lib/storage/index.ts` — no other code needs to change.
// =============================================================================

export interface UploadInput {
  /** Raw file bytes (post client-side compression). */
  body: Buffer;
  /** Opaque storage key — provider decides format. */
  key: string;
  /** MIME type (e.g. "image/jpeg"). */
  mimeType: string;
  /** Original filename (for metadata). */
  originalName: string;
}

export interface UploadResult {
  /** Opaque storage key (echo of input). */
  key: string;
  /** Public URL the browser can load. */
  url: string;
  /** Final byte size on storage. */
  size: number;
}

export interface StorageProvider {
  /** Provider name (used for telemetry / debugging). */
  readonly name: string;

  /** Upload bytes; returns the URL & size. */
  upload(input: UploadInput): Promise<UploadResult>;

  /** Delete a previously-uploaded object. Idempotent — errors are swallowed. */
  delete(key: string): Promise<void>;

  /** Get a public URL for a key (no upload). */
  getUrl(key: string): string;

  /** Verify the provider is configured correctly. */
  healthCheck(): Promise<{ ok: boolean; error?: string }>;
}

export class StorageError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'StorageError';
  }
}
