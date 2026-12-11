import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import { dataDir } from './extras.ts';

/**
 * Backups managed from the dashboard (Settings → Backups).
 *
 * Two kinds, both kept for `retentionDays` (default 10, never fewer than the newest 3):
 *  - database snapshots taken by the app itself: before staff changes (at most one every `minutesBetween` minutes),
 *    and on demand from the dashboard. Small and fast (consistent copies via VACUUM INTO, gzipped), in DATA_DIR/backups.
 *  - full archives (databases + uploads + mirrored legacy files) made by the server's cron and before every deploy
 *    (deploy/scripts/backup.sh), which reads the same retention from DATA_DIR/backups/policy.json. They are listed here
 *    when the server mounts its backup folder read-only at HOST_BACKUP_DIR (deploy/docker-compose.yml).
 */
export type BackupPolicy = { retentionDays: number; beforeChanges: boolean; minutesBetween: number };
export type BackupEntry = { name: string; kind: 'snapshot' | 'archive'; label: string; at: string; bytes: number };

export const DEFAULT_POLICY: BackupPolicy = { retentionDays: 10, beforeChanges: true, minutesBetween: 60 };
const KEEP_AT_LEAST = 3;
/** The content database (from DATABASE_URL when it is a local file) and the extras store, by archive name. */
function databases(): Array<[string, string]> {
  const url = process.env.DATABASE_URL || 'file:./data/payload.db';
  const payloadDb = url.startsWith('file:') ? url.slice('file:'.length) : join(dataDir(), 'payload.db');
  return [['payload.db', payloadDb], ['extras.db', join(dataDir(), 'extras.db')]];
}

export const backupDir = (): string => process.env.BACKUP_APP_DIR || join(dataDir(), 'backups');
const hostDir = (): string | null => process.env.HOST_BACKUP_DIR || null;
const policyPath = () => join(backupDir(), 'policy.json');

export function clampPolicy(input: Partial<Record<keyof BackupPolicy, unknown>>, base: BackupPolicy = DEFAULT_POLICY): BackupPolicy {
  const int = (v: unknown, min: number, max: number, fallback: number) => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : Number.NaN;
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
  };
  return {
    retentionDays: int(input.retentionDays, 3, 90, base.retentionDays),
    beforeChanges: typeof input.beforeChanges === 'boolean' ? input.beforeChanges : base.beforeChanges,
    minutesBetween: int(input.minutesBetween, 15, 1440, base.minutesBetween),
  };
}

export function readPolicy(): BackupPolicy {
  try {
    return clampPolicy(JSON.parse(readFileSync(policyPath(), 'utf8')));
  } catch {
    return DEFAULT_POLICY;
  }
}

export function writePolicy(input: Partial<Record<keyof BackupPolicy, unknown>>): BackupPolicy {
  const policy = clampPolicy(input, readPolicy());
  mkdirSync(backupDir(), { recursive: true });
  const tmp = `${policyPath()}.tmp`;
  writeFileSync(tmp, JSON.stringify(policy, null, 2));
  renameSync(tmp, policyPath());
  return policy;
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const SNAPSHOT = /^snapshot-(\d{8}-\d{6})-([a-z-]+)$/;
const ARCHIVE = /^hadramout-([a-z-]+)-(\d{8}-\d{6})\.tgz$/;
const parseStamp = (s: string) => new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`);

function dirBytes(path: string): number {
  return readdirSync(path).reduce((sum, f) => sum + statSync(join(path, f)).size, 0);
}

export function listBackups(): BackupEntry[] {
  const out: BackupEntry[] = [];
  const dir = backupDir();
  if (existsSync(dir)) {
    for (const name of readdirSync(dir)) {
      const m = SNAPSHOT.exec(name);
      if (m) out.push({ name, kind: 'snapshot', label: m[2], at: parseStamp(m[1]).toISOString(), bytes: dirBytes(join(dir, name)) });
    }
  }
  const host = hostDir();
  if (host && existsSync(host)) {
    for (const name of readdirSync(host)) {
      const m = ARCHIVE.exec(name);
      // the server's cron writes local time; its mtime is the reliable clock
      if (m) {
        const st = statSync(join(host, name));
        out.push({ name, kind: 'archive', label: m[1], at: st.mtime.toISOString(), bytes: st.size });
      }
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

let running: Promise<BackupEntry> | null = null;

/** A consistent, gzipped copy of each database. Concurrent calls share one run. */
export function snapshot(label: string, now = new Date()): Promise<BackupEntry> {
  if (running) return running;
  running = (async () => {
    const safe = label.toLowerCase().replace(/[^a-z-]/g, '').slice(0, 24) || 'manual';
    const name = `snapshot-${stamp(now)}-${safe}`;
    const target = join(backupDir(), name);
    const partial = `${target}.partial`;
    rmSync(partial, { recursive: true, force: true });
    mkdirSync(partial, { recursive: true });
    try {
      for (const [file, src] of databases()) {
        if (!existsSync(src)) continue;
        const raw = join(partial, file);
        const db = new DatabaseSync(src, { readOnly: true });
        try {
          db.exec(`VACUUM INTO '${raw.replace(/'/g, "''")}'`);
        } finally {
          db.close();
        }
        await pipeline(createReadStream(raw), createGzip({ level: 6 }), createWriteStream(`${raw}.gz`));
        rmSync(raw);
      }
      renameSync(partial, target);
    } catch (err) {
      rmSync(partial, { recursive: true, force: true });
      throw err;
    }
    prune();
    return { name, kind: 'snapshot' as const, label: safe, at: now.toISOString(), bytes: dirBytes(target) };
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Deletes snapshots older than the retention, always keeping the newest few. Archives are pruned by the server script. */
export function prune(policy = readPolicy(), now = Date.now()): string[] {
  const dir = backupDir();
  if (!existsSync(dir)) return [];
  const snaps = readdirSync(dir)
    .map((name) => ({ name, m: SNAPSHOT.exec(name) }))
    .filter((s): s is { name: string; m: RegExpExecArray } => Boolean(s.m))
    .map((s) => ({ name: s.name, at: parseStamp(s.m[1]).getTime() }))
    .sort((a, b) => b.at - a.at);
  const cutoff = now - policy.retentionDays * 86_400_000;
  const gone = snaps.slice(KEEP_AT_LEAST).filter((s) => s.at < cutoff);
  for (const s of gone) rmSync(join(dir, s.name), { recursive: true, force: true });
  return gone.map((s) => s.name);
}

let lastBeforeChange = 0;

/**
 * Called before staff create, change or delete anything (collection hooks): one snapshot per `minutesBetween` window,
 * so a burst of edits costs one copy. A failed snapshot is logged and does not block the editor's work.
 */
export async function snapshotBeforeChange(log?: (msg: string, err?: unknown) => void, now = Date.now()): Promise<boolean> {
  const policy = readPolicy();
  if (!policy.beforeChanges) return false;
  const windowMs = policy.minutesBetween * 60_000;
  if (now - lastBeforeChange < windowMs) return false;
  const newest = listBackups().find((b) => b.kind === 'snapshot');
  if (newest && now - Date.parse(newest.at) < windowMs) {
    lastBeforeChange = Date.parse(newest.at);
    return false;
  }
  lastBeforeChange = now;
  try {
    await snapshot('before-change', new Date(now));
    return true;
  } catch (err) {
    log?.('backup before change failed', err);
    return false;
  }
}
