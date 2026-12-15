import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';

/** The byte range a `Range: bytes=…` header asks for; null when there is none, 'invalid' when it cannot be satisfied. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | null | 'invalid' {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (m[1] === '' && m[2] === '')) return null;
  const start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start > end || start >= size ? 'invalid' : { start, end };
}

/** A file from disk as a stream (a 64 MB issue is never held in memory), with byte ranges so PDF readers open at any page. */
export async function fileResponse(file: string, headers: Record<string, string>, range: string | null): Promise<Response> {
  const { size } = await stat(file);
  const r = parseRange(range, size);
  if (r === 'invalid') return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  const body = Readable.toWeb(createReadStream(file, r ?? undefined)) as ReadableStream<Uint8Array>;
  const common = { ...headers, 'accept-ranges': 'bytes' };
  return r
    ? new Response(body, { status: 206, headers: { ...common, 'content-length': String(r.end - r.start + 1), 'content-range': `bytes ${r.start}-${r.end}/${size}` } })
    : new Response(body, { headers: { ...common, 'content-length': String(size) } });
}
