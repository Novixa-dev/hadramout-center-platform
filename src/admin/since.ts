/** How long ago (or how soon) in words: «قبل 3 أيام», «أمس», "2 months ago". Days and longer by calendar distance, minutes and hours by the clock. */
export function since(iso: string, lang: 'ar' | 'en', now: Date = new Date()): string {
  const then = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  const ms = then.getTime() - now.getTime();
  if (Number.isNaN(ms)) return '';
  const rtf = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { numeric: 'auto' });
  const minutes = Math.round(ms / 60_000);
  if (iso.length > 10 && Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  if (iso.length > 10 && Math.abs(minutes) < 24 * 60) return rtf.format(Math.round(minutes / 60), 'hour');
  const days = Math.round(ms / 86_400_000);
  if (Math.abs(days) < 30) return rtf.format(days, 'day');
  if (Math.abs(days) < 350) return rtf.format(Math.round(days / 30.44), 'month');
  return rtf.format(Math.round(days / 365.25), 'year');
}
