import { NextResponse } from 'next/server';
import { getPayloadClient } from '../../../../lib/runtime.ts';
import { allow } from '../../../../lib/ratelimit.ts';
import { listBackups, readPolicy, snapshot, writePolicy } from '../../../../lib/backups.ts';

export const dynamic = 'force-dynamic';

const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'cache-control': 'private, no-store' } });

/** Admins only (Payload session). Everyone else gets 401 and learns nothing about the backups. */
async function admin(req: Request) {
  if (!req.headers.get('cookie')?.includes('payload-token') && !req.headers.get('authorization')) return null;
  const payload = await getPayloadClient();
  const { user } = await payload.auth({ headers: req.headers });
  return user && (user as { role?: unknown }).role === 'admin' ? user : null;
}

/** A change must come from the admin page itself: same origin, JSON body (a cross-site form cannot send either). */
function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host && (req.headers.get('content-type') ?? '').startsWith('application/json');
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  const user = await admin(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const items = listBackups();
  return json({ policy: readPolicy(), items, totalBytes: items.reduce((s, i) => s + i.bytes, 0) });
}

export async function POST(req: Request) {
  const user = await admin(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  const body = (await req.json().catch(() => null)) as { action?: unknown; retentionDays?: unknown; beforeChanges?: unknown; minutesBetween?: unknown } | null;
  if (body?.action === 'policy') {
    return json({ policy: writePolicy({ retentionDays: body.retentionDays, beforeChanges: body.beforeChanges, minutesBetween: body.minutesBetween }) });
  }
  if (body?.action === 'snapshot') {
    // a snapshot is a few seconds of disk work: a handful an hour is plenty
    if (!allow(`backup:${user.id}`, 6, 3600)) return json({ error: 'rate limited' }, 429);
    try {
      return json({ item: await snapshot('manual') });
    } catch (err) {
      (await getPayloadClient()).logger.error({ err, msg: 'manual backup failed' });
      return json({ error: 'backup failed' }, 500);
    }
  }
  return json({ error: 'bad request' }, 400);
}
