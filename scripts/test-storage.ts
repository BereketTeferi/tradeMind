// Smoke-test for the storage abstraction.
// Run with: npx tsx scripts/test-storage.ts

import { getStorage } from '../src/lib/storage';
import { promises as fs } from 'node:fs';
import path from 'node:path';

let pass = 0;
let fail = 0;
async function check(label: string, fn: () => Promise<boolean> | boolean) {
  try {
    const ok = await fn();
    if (ok) {
      pass++;
      console.log(`  ✓ ${label}`);
    } else {
      fail++;
      console.log(`  ✗ ${label}`);
    }
  } catch (e) {
    fail++;
    console.log(`  ✗ ${label} — ${e instanceof Error ? e.message : String(e)}`);
  }
}

async function main() {
  const storage = getStorage();
  console.log(`\nUsing storage driver: ${storage.name}\n`);

  const health = await storage.healthCheck();
  console.log('== healthCheck ==');
  console.log(`  ${health.ok ? '✓' : '✗'} healthy${health.error ? ` — ${health.error}` : ''}`);
  if (!health.ok) {
    process.exit(1);
  }
  pass++;

  const testKey = `test/${Date.now()}-sample.png`;
  const testBody = Buffer.from('hello world', 'utf-8');

  console.log('\n== upload ==');
  const uploadResult = await storage.upload({
    body: testBody,
    key: testKey,
    mimeType: 'image/png',
    originalName: 'sample.png',
  });
  await check('returns key', () => uploadResult.key === testKey);
  await check('returns size', () => uploadResult.size === testBody.length);
  await check('returns URL', () => uploadResult.url === storage.getUrl(testKey));

  console.log('\n== file exists on disk ==');
  // Local provider writes under public/uploads
  const filePath = path.join(process.cwd(), 'public', 'uploads', testKey);
  await check('written to public/uploads', async () => {
    try {
      const stat = await fs.stat(filePath);
      return stat.size === testBody.length;
    } catch {
      return false;
    }
  });

  console.log('\n== delete ==');
  await storage.delete(testKey);
  await check('file removed from disk', async () => {
    try {
      await fs.stat(filePath);
      return false;
    } catch (e) {
      return (e as NodeJS.ErrnoException).code === 'ENOENT';
    }
  });

  console.log('\n== idempotent delete ==');
  await check('delete twice does not throw', async () => {
    try {
      await storage.delete(testKey);
      await storage.delete(testKey);
      return true;
    } catch {
      return false;
    }
  });

  console.log('\n== URL format ==');
  await check('URL starts with /uploads/', () =>
    storage.getUrl('foo/bar.png').startsWith('/uploads/'),
  );

  console.log(`\nResults: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
