/**
 * The production release window shown in the top bar while the site moves to its final host.
 * Defaults: starts Friday 11 December 2026 at 23:00 and is complete by Monday 14 December 2026 at 06:00, Mukalla time (UTC+3).
 * LAUNCH_START / LAUNCH_READY (ISO 8601) override them at run time; once LAUNCH_READY has passed the bar disappears by itself.
 */
const DEFAULT_START = '2026-12-11T23:00:00+03:00';
const DEFAULT_READY = '2026-12-14T06:00:00+03:00';

function parse(value: string | undefined, fallback: string): number {
  const ms = Date.parse(value || fallback);
  return Number.isFinite(ms) ? ms : Date.parse(fallback);
}

export function launchWindow(): { start: number; ready: number } {
  return { start: parse(process.env.LAUNCH_START, DEFAULT_START), ready: parse(process.env.LAUNCH_READY, DEFAULT_READY) };
}

export type LaunchPhase = 'soon' | 'running' | 'done';

export function launchPhase(now: number, w: { start: number; ready: number }): LaunchPhase {
  if (now < w.start) return 'soon';
  return now < w.ready ? 'running' : 'done';
}

/** Remaining time split for display; never negative. */
export function countdownParts(ms: number): { days: number; hours: number; minutes: number; seconds: number } {
  const total = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 };
}
