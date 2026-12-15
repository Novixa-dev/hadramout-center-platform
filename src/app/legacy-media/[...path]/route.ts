import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { LEGACY_SOURCES, contentTypeFor, resolveLegacyPath } from '../../../lib/legacy-media.ts';
import { fileResponse } from '../../../lib/serve-file.ts';

const MAX_BYTES = 100 * 1024 * 1024;

export const dynamic = 'force-dynamic';

const HEADERS = (rel: string) => ({
  'content-type': contentTypeFor(rel),
  'cache-control': 'public, max-age=31536000, immutable',
  'x-content-type-options': 'nosniff',
  // SVG from a third party must never run scripts
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
});

/**
 * Images of the migrated content. Served from the local cache (`$DATA_DIR/legacy-media`); a missing file is fetched
 * once from the old site and kept, so the platform keeps working after the old host goes away
 * (run `npm run import:images` to pre-fill the cache in bulk).
 */
/** Downloads one file to the cache, streamed; false when no source has it. Throws when a source could not be reached. */
async function mirror(rel: string, file: string): Promise<boolean> {
  const path = rel.split('/').map(encodeURIComponent).join('/');
  for (const source of LEGACY_SOURCES) {
    const res = await fetch(`${source}${path}`, { signal: AbortSignal.timeout(60_000), redirect: 'error' });
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || !res.body || !/^(image\/|application\/pdf)/.test(type)) {
      await res.body?.cancel();
      if (res.status >= 500) throw new Error(`upstream ${res.status}`);
      continue;
    }
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.${randomUUID()}.tmp`;
    let bytes = 0;
    const cap = new Transform({
      transform(chunk: Buffer, _enc, done) {
        bytes += chunk.length;
        done(bytes > MAX_BYTES ? new Error('too large') : null, chunk);
      },
    });
    try {
      await pipeline(Readable.fromWeb(res.body as NodeReadableStream), cap, createWriteStream(tmp));
      await rename(tmp, file);
    } catch (err) {
      await rm(tmp, { force: true });
      throw err;
    }
    return true;
  }
  return false;
}

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  let target: ReturnType<typeof resolveLegacyPath>;
  try {
    target = resolveLegacyPath(path);
  } catch {
    return new Response('Not found', { status: 404 });
  }
  if (!target) return new Response('Not found', { status: 404 });

  try {
    if (!existsSync(target.file) && !(await mirror(target.rel, target.file))) return new Response('Not found', { status: 404 });
    return await fileResponse(target.file, HEADERS(target.rel), req.headers.get('range'));
  } catch {
    return new Response('Upstream unavailable', { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}
