'use client';

import { useState } from 'react';
import type { BackupEntry, BackupPolicy } from '../../lib/backups.ts';

const S = {
  ar: {
    title: 'النسخ الاحتياطي',
    intro: 'نسخة كاملة كل ليلة وقبل كل تحديث للمنصة، ونسخة من قاعدة البيانات قبل تعديلات الفريق. تُحذف النسخ الأقدم من مدة الاحتفاظ، وتبقى أحدث ثلاث دائماً.',
    settings: 'الإعدادات',
    retention: 'مدة الاحتفاظ (أيام)',
    retentionHint: 'من 3 إلى 90 يوماً. الافتراضي 10.',
    before: 'نسخة قبل تعديلات الفريق والرفع والحذف',
    between: 'نسخة واحدة على الأكثر كل (دقيقة)',
    betweenHint: 'سلسلة تعديلات متتالية تكلّف نسخة واحدة.',
    save: 'حفظ الإعدادات',
    saved: 'حُفظت الإعدادات.',
    now: 'نسخة الآن',
    working: 'جارٍ النسخ…',
    done: 'تمت النسخة.',
    failed: 'تعذّر الإجراء، حاولوا مرة أخرى.',
    list: 'النسخ المتوفرة',
    empty: 'لا نسخ بعد.',
    total: 'المجموع',
    kind: { snapshot: 'قاعدة البيانات', archive: 'كاملة (مع الملفات)' },
    label: { daily: 'يومية', 'pre-deploy': 'قبل تحديث', manual: 'يدوية', 'before-change': 'قبل تعديل' } as Record<string, string>,
    cols: ['التاريخ', 'النوع', 'السبب', 'الحجم'],
    restore: 'الاستعادة يتولاها فريق نوڤيكسا من هذه النسخ عند الطلب.',
  },
  en: {
    title: 'Backups',
    intro: 'A full backup every night and before every platform update, and a database copy before staff changes. Backups older than the retention are deleted; the newest three are always kept.',
    settings: 'Settings',
    retention: 'Keep backups for (days)',
    retentionHint: '3 to 90 days. Default 10.',
    before: 'Back up before staff edits, uploads and deletions',
    between: 'At most one copy every (minutes)',
    betweenHint: 'A burst of edits costs one copy.',
    save: 'Save settings',
    saved: 'Settings saved.',
    now: 'Back up now',
    working: 'Backing up…',
    done: 'Backup done.',
    failed: 'That did not work, please try again.',
    list: 'Available backups',
    empty: 'No backups yet.',
    total: 'Total',
    kind: { snapshot: 'Database', archive: 'Full (with files)' },
    label: { daily: 'Daily', 'pre-deploy': 'Before update', manual: 'Manual', 'before-change': 'Before edit' } as Record<string, string>,
    cols: ['Date', 'Type', 'Reason', 'Size'],
    restore: 'Restores are done by the Novixa team from these backups on request.',
  },
};

const size = (b: number, lang: 'ar' | 'en') => {
  const units = lang === 'en' ? ['B', 'KB', 'MB', 'GB'] : ['بايت', 'ك.ب', 'م.ب', 'غ.ب'];
  let i = 0;
  let n = b;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toLocaleString(lang === 'en' ? 'en' : 'ar-EG-u-nu-latn', { maximumFractionDigits: n < 10 ? 1 : 0 })} ${units[i]}`;
};

export function BackupsPanel({ lang, initial }: { lang: 'ar' | 'en'; initial: { policy: BackupPolicy; items: BackupEntry[] } }) {
  const t = S[lang];
  const [policy, setPolicy] = useState(initial.policy);
  const [items, setItems] = useState(initial.items);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error' | 'busy'; text: string } | null>(null);
  const fmt = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });

  const post = async (body: object) => {
    const res = await fetch('/api/hc/backups', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  };
  const refresh = async () => {
    const res = await fetch('/api/hc/backups', { credentials: 'same-origin' });
    if (res.ok) setItems((await res.json()).items);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ kind: 'busy', text: '…' });
    try {
      setPolicy((await post({ action: 'policy', ...policy })).policy);
      setStatus({ kind: 'ok', text: t.saved });
    } catch {
      setStatus({ kind: 'error', text: t.failed });
    }
  };
  const now = async () => {
    setStatus({ kind: 'busy', text: t.working });
    try {
      await post({ action: 'snapshot' });
      await refresh();
      setStatus({ kind: 'ok', text: t.done });
    } catch {
      setStatus({ kind: 'error', text: t.failed });
    }
  };
  const total = items.reduce((s, i) => s + i.bytes, 0);

  return (
    <div className="hc-backups">
      <header className="hc-backups__head">
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
        <button type="button" className="btn btn--style-primary" onClick={now} disabled={status?.kind === 'busy'}>
          {status?.kind === 'busy' && status.text === t.working ? t.working : t.now}
        </button>
      </header>
      <p className="hc-backups__status" role="status" aria-live="polite" data-kind={status?.kind}>
        {status && status.kind !== 'busy' ? status.text : ''}
      </p>

      <form className="hc-backups__card" onSubmit={save}>
        <h2>{t.settings}</h2>
        <label className="hc-backups__field">
          <span>{t.retention}</span>
          <input type="number" min={3} max={90} required value={policy.retentionDays} onChange={(e) => setPolicy({ ...policy, retentionDays: Number(e.target.value) })} aria-describedby="hc-bk-ret" />
          <small id="hc-bk-ret">{t.retentionHint}</small>
        </label>
        <label className="hc-backups__check">
          <input type="checkbox" checked={policy.beforeChanges} onChange={(e) => setPolicy({ ...policy, beforeChanges: e.target.checked })} />
          <span>{t.before}</span>
        </label>
        <label className="hc-backups__field">
          <span>{t.between}</span>
          <input type="number" min={15} max={1440} step={15} required disabled={!policy.beforeChanges} value={policy.minutesBetween} onChange={(e) => setPolicy({ ...policy, minutesBetween: Number(e.target.value) })} aria-describedby="hc-bk-btw" />
          <small id="hc-bk-btw">{t.betweenHint}</small>
        </label>
        <button type="submit" className="btn btn--style-secondary" disabled={status?.kind === 'busy'}>{t.save}</button>
      </form>

      <section className="hc-backups__card">
        <h2>
          {t.list} <small>· {t.total} {size(total, lang)}</small>
        </h2>
        {items.length === 0 ? (
          <p>{t.empty}</p>
        ) : (
          <div className="hc-backups__table">
            <table>
              <thead>
                <tr>{t.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.kind + i.name}>
                    <td><time dateTime={i.at}>{fmt.format(new Date(i.at))}</time></td>
                    <td>{t.kind[i.kind]}</td>
                    <td>{t.label[i.label] ?? i.label}</td>
                    <td dir="ltr">{size(i.bytes, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="hc-backups__note">{t.restore}</p>
      </section>
    </div>
  );
}
