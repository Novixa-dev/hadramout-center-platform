import { describe, test as it } from 'node:test';
import assert from 'node:assert/strict';
import { countdownParts, launchPhase, launchWindow } from '../../src/lib/launch.ts';

describe('launch window', () => {
  it('defaults to Friday 23:00 → Monday 06:00, Mukalla time', () => {
    const w = launchWindow();
    assert.equal(new Date(w.start).toISOString(), '2026-12-11T20:00:00.000Z');
    assert.equal(new Date(w.ready).toISOString(), '2026-12-14T03:00:00.000Z');
  });

  it('moves through soon → running → done', () => {
    const w = { start: 1000, ready: 2000 };
    assert.equal(launchPhase(999, w), 'soon');
    assert.equal(launchPhase(1000, w), 'running');
    assert.equal(launchPhase(2000, w), 'done');
  });

  it('splits the remaining time and never goes negative', () => {
    assert.deepEqual(countdownParts(((2 * 24 + 7) * 3600 + 58 * 60 + 12) * 1000), { days: 2, hours: 7, minutes: 58, seconds: 12 });
    assert.deepEqual(countdownParts(-5000), { days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it('accepts an override and ignores a malformed one', () => {
    process.env.LAUNCH_READY = '2027-01-01T00:00:00Z';
    process.env.LAUNCH_START = 'not a date';
    const w = launchWindow();
    assert.equal(new Date(w.ready).toISOString(), '2027-01-01T00:00:00.000Z');
    assert.equal(new Date(w.start).toISOString(), '2026-12-11T20:00:00.000Z');
    delete process.env.LAUNCH_READY;
    delete process.env.LAUNCH_START;
  });
});
