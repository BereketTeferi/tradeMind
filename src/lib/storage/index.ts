// =============================================================================
// TradeMind — Storage factory
// =============================================================================
// Pick the right provider based on env vars. To swap to S3 / Vercel Blob in
// production, implement the class and switch on `process.env.STORAGE_DRIVER`.
// =============================================================================

import { LocalStorageProvider } from './local-storage';
import type { StorageProvider } from './types';

let cached: StorageProvider | null = null;

export function getStorage(): StorageProvider {
  if (cached) return cached;
  const driver = (process.env.STORAGE_DRIVER ?? 'local').toLowerCase();

  switch (driver) {
    case 'local':
      cached = new LocalStorageProvider();
      break;
    // case 's3': cached = new S3StorageProvider(); break;
    // case 'vercel-blob': cached = new VercelBlobStorageProvider(); break;
    default:
      throw new Error(`Unknown storage driver: ${driver}`);
  }
  return cached;
}

export type { StorageProvider } from './types';
