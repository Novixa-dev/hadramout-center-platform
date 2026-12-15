import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dir = mkdtempSync(join(tmpdir(), 'hc-backups-'));
process.env.DATA_DIR = dir;
process.env.DATABASE_URL = `file:${join(dir, 'payload.db')}`;
delete process.env.BACKUP_APP_DIR;
delete process.env.HOST_BACKUP_DIR;
const db = new DatabaseSync(join(dir, 'payload.db'));
db.exec("CREATE TABLE t (x TEXT); INSERT INTO t VALUES ('hello')");
db.close();

const { clampPolicy, listBackups, prune, readPolicy, snapshot, snapshotBeforeChange, writePolicy, DEFAULT_POLICY } = await import('../../src/lib/backups.ts');

describe('backups', () => {
  test('policy defaults to 10 days and is clamped to safe values', () => {
    assert.deepEqual(readPolicy(), DEFAULT_POLICY);
    assert.equal(DEFAULT_POLICY.retentionDays, 10);
    assert.deepEqual(clampPolicy({ retentionDays: 0, minutesBetween: 1, beforeChanges: 'yes' }), { retentionDays: 3, minutesBetween: 15, beforeChanges: true });
    assert.deepEqual(clampPolicy({ retentionDays: '500', minutesBetween: 99999 }), { retentionDays: 90, minutesBetween: 1440, beforeChanges: true });
    assert.equal(writePolicy({ retentionDays: 7 }).retentionDays, 7);
    assert.equal(readPolicy().retentionDays, 7);
  });

  test('a snapshot copies each database, gzipped, and is listed', async () => {
    const e = await snapshot('manual', new Date('2026-12-11T20:00:00Z'));
    assert.equal(e.name, 'snapshot-20261211-200000-manual');
    assert.deepEqual(readdirSync(join(dir, 'backups', e.name)), ['payload.db.gz']);
    assert.ok(listBackups().some((b) => b.name === e.name && b.kind === 'snapshot' && b.bytes > 0));
  });

  test('pruning removes old snapshots but always keeps the newest three', async () => {
    for (const d of ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']) mkdirSync(join(dir, 'backups', `snapshot-${d.replace(/-/g, '')}-030000-daily`));
    const gone = prune({ retentionDays: 7, beforeChanges: true, minutesBetween: 60 }, Date.parse('2026-12-11T21:00:00Z'));
    assert.deepEqual(gone.sort(), ['snapshot-20261101-030000-daily', 'snapshot-20261102-030000-daily']);
    assert.ok(existsSync(join(dir, 'backups', 'snapshot-20261104-030000-daily')));
  });

  test('before-change snapshots are throttled to one per window and can be switched off', async () => {
    writePolicy({ beforeChanges: true, minutesBetween: 60 });
    const t0 = Date.parse('2026-12-12T10:00:00Z');
    assert.equal(await snapshotBeforeChange(undefined, t0), true);
    assert.equal(await snapshotBeforeChange(undefined, t0 + 10 * 60_000), false);
    assert.equal(await snapshotBeforeChange(undefined, t0 + 61 * 60_000), true);
    writePolicy({ beforeChanges: false });
    assert.equal(await snapshotBeforeChange(undefined, t0 + 200 * 60_000), false);
  });
});
