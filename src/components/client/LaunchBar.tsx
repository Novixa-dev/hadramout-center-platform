'use client';

import { useEffect, useState } from 'react';
import { countdownParts, launchPhase } from '../../lib/launch.ts';

type Labels = {
  soon: string;
  soonDetail: string;
  running: string;
  runningDetail: string;
  short: string;
  left: string;
  days: { one: string; two: string; few: string; many: string };
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Staging deployments must never be mistaken for the live site: outside the release window this is the preview notice.
 * Top bar during the production release: what is happening, until when, and a live countdown to completion.
 * The phase is decided again in the browser, so a page cached before 23:00 or before the end still shows the right state;
 * after the end it falls back to the preview notice (staging) or to nothing (production).
 * Phones get the title, «until Monday 6:00» and the timer; wider screens the full sentence.
 */
export function LaunchBar({ start, ready, labels, fallback, initialNow, locale }: { start: number; ready: number; labels: Labels; fallback: string | null; initialNow: number; locale: string }) {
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
  const plural = new Intl.PluralRules(locale).select(t.days);
  const dayWord = plural === 'one' ? labels.days.one : plural === 'two' ? labels.days.two : plural === 'few' ? labels.days.few : labels.days.many;
  return (
    <div className={`staging-bar launch-bar launch-bar--${phase}`} role="note" data-site-notice="launch">
      <span className="launch-bar__dot" aria-hidden="true" />
      <strong className="launch-bar__title">{phase === 'soon' ? labels.soon : labels.running}</strong>
      <span className="launch-bar__detail">{phase === 'soon' ? labels.soonDetail : labels.runningDetail}</span>
      <span className="launch-bar__short">{labels.short}</span>
      <span className="launch-bar__timer" suppressHydrationWarning>
        <span className="launch-bar__left">{labels.left}</span>
        {t.days > 0 ? (
          <span className="launch-bar__days" suppressHydrationWarning>
            {/* Arabic says «يوم» / «يومان» without the number */ locale.startsWith('ar') && (plural === 'one' || plural === 'two') ? dayWord : `${t.days} ${dayWord}`}
          </span>
        ) : null}
        <time dir="ltr" dateTime={`PT${Math.max(0, Math.floor((ready - now) / 1000))}S`} suppressHydrationWarning>
          {pad(t.hours)}:{pad(t.minutes)}:{pad(t.seconds)}
        </time>
      </span>
    </div>
  );
}
