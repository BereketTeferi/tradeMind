// =============================================================================
// Local filesystem storage provider (development)
// =============================================================================
// Files are written under `public/uploads/<key>` and served by Next.js at
// `/uploads/<key>`. This is fine for local dev — DO NOT use in production
// on Vercel (filesystem is ephemeral). Swap to Vercel Blob or S3 there.
// =============================================================================

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { StorageError, type StorageProvider, type UploadInput, type UploadResult } from './types';

const ROOT = path.join(process.cwd(), 'public', 'uploads');

export class LocalStorageProvider implements StorageProvider {
  readonly name = 'local';

  async upload(input: UploadInput): Promise<UploadResult> {
    const safeKey = this.sanitizeKey(input.key);
    const fullPath = path.join(ROOT, safeKey);
    const dir = path.dirname(fullPath);

    try {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(fullPath, input.body);
      const stat = await fs.stat(fullPath);
      return {
        key: safeKey,
        url: this.getUrl(safeKey),
        size: stat.size,
      };
    } catch (e) {
      throw new StorageError(
        `Failed to write file to ${fullPath}: ${e instanceof Error ? e.message : String(e)}`,
        'WRITE_FAILED',
      );
    }
  }

  async delete(key: string): Promise<void> {
    const safeKey = this.sanitizeKey(key);
    const fullPath = path.join(ROOT, safeKey);
    try {
      await fs.unlink(fullPath);
    } catch (e) {
      // Idempotent: ignore "file not found"
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new StorageError(
          `Failed to delete ${fullPath}: ${e instanceof Error ? e.message : String(e)}`,
          'DELETE_FAILED',
        );
      }
    }
  }

  getUrl(key: string): string {
    return `/uploads/${key}`;
  }

  async healthCheck(): Promise<{ ok: boolean; error?: string }> {
    try {
      await fs.mkdir(ROOT, { recursive: true });
      // Verify writable
      const testPath = path.join(ROOT, '.healthcheck');
      await fs.writeFile(testPath, 'ok');
      await fs.unlink(testPath);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }

  /** Strip any ".." or absolute paths — prevent directory traversal. */
  private sanitizeKey(key: string): string {
    return key
      .replace(/^\/+/, '')
      .replace(/\.\.+/g, '')
      .replace(/[^a-zA-Z0-9._/-]/g, '_');
  }
}
