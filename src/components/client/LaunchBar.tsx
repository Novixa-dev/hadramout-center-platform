'use client';

import { useEffect, useState } from 'react';
import { countdownParts, launchPhase } from '../../lib/launch.ts';

type Labels = { soon: string; running: string; left: string; days: string };

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Staging deployments must never be mistaken for the live site: outside the release window this is the preview notice.
 * Top bar during the production release: what is happening, until when, and a live countdown to completion.
 * The phase is decided again in the browser, so a page cached before 23:00 or before the end still shows the right state;
 * after the end it falls back to the preview notice (staging) or to nothing (production).
 */
export function LaunchBar({ start, ready, labels, fallback, initialNow }: { start: number; ready: number; labels: Labels; fallback: string | null; initialNow: number }) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const phase = launchPhase(now, { start, ready });
  if (phase === 'done') {
    return fallback ? <div className="staging-bar" role="note" data-site-notice="preview">{fallback}</div> : null;
  }
  const t = countdownParts(ready - now);
  return (
    <div className={`staging-bar launch-bar launch-bar--${phase}`} role="note" data-site-notice="launch">
      <span className="launch-bar__dot" aria-hidden="true" />
      <span className="launch-bar__text">{phase === 'soon' ? labels.soon : labels.running}</span>
      <span className="launch-bar__timer">
        <span className="launch-bar__left">{labels.left}</span>{' '}
        <time dir="ltr" dateTime={`PT${Math.max(0, Math.floor((ready - now) / 1000))}S`} suppressHydrationWarning>
          {t.days > 0 ? `${t.days}${labels.days} ` : ''}{pad(t.hours)}:{pad(t.minutes)}:{pad(t.seconds)}
        </time>
      </span>
    </div>
  );
}
