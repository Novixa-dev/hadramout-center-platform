'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@payloadcms/ui';
import { GROUPS, SECTIONS } from '../sections.ts';

interface QuickItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  kind: 'section' | 'content';
}

const CONTENT_COLLECTIONS = [
  { slug: 'articles', ar: 'مقال', en: 'Article' },
  { slug: 'news', ar: 'خبر', en: 'News' },
  { slug: 'events', ar: 'فعالية', en: 'Event' },
  { slug: 'books', ar: 'كتاب', en: 'Book' },
  { slug: 'pages', ar: 'صفحة', en: 'Page' },
] as const;

const EXTRA_ROUTES = [
  { id: 'route:site', ar: 'إعدادات الموقع', en: 'Site settings', groupAr: 'الإدارة', groupEn: 'Administration', href: '/admin/globals/site' },
  { id: 'route:backups', ar: 'النسخ الاحتياطي', en: 'Backups', groupAr: 'الإدارة', groupEn: 'Administration', href: '/admin/backups' },
] as const;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

/**
 * Modern quick-search inside the admin sidebar:
 * - Instant bilingual filtering of all sections, groups, and admin utilities.
 * - Debounced live search across articles, news, events, books, and pages.
 * - Keyboard accessible (Ctrl/Cmd+K to focus, ArrowUp/Down, Enter, Escape).
 */
export const NavSearch: React.FC = () => {
  const { i18n } = useTranslation();
  const router = useRouter();
  const lang = i18n?.language === 'en' ? 'en' : 'ar';

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [contentHits, setContentHits] = useState<QuickItem[]>([]);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const sectionHits = useMemo<QuickItem[]>(() => {
    const q = norm(query.trim());
    if (!q) return [];
    const out: QuickItem[] = [];
    for (const s of SECTIONS) {
      const hay = norm(`${s.label.ar} ${s.label.en} ${s.slug} ${GROUPS[s.group].ar} ${GROUPS[s.group].en}`);
      if (hay.includes(q)) {
        out.push({
          id: `sec:${s.slug}`,
          title: s.label[lang],
          subtitle: GROUPS[s.group][lang],
          href: `/admin/collections/${s.slug}`,
          kind: 'section',
        });
      }
    }
    for (const r of EXTRA_ROUTES) {
      const hay = norm(`${r.ar} ${r.en} ${r.groupAr} ${r.groupEn}`);
      if (hay.includes(q)) {
        out.push({
          id: r.id,
          title: lang === 'en' ? r.en : r.ar,
          subtitle: lang === 'en' ? r.groupEn : r.groupAr,
          href: r.href,
          kind: 'section',
        });
      }
    }
    return out.slice(0, 7);
  }, [query, lang]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setContentHits([]);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = `where[title][contains]=${encodeURIComponent(trimmed)}&limit=3&depth=0&locale=${lang}`;
        const results = await Promise.all(
          CONTENT_COLLECTIONS.map(async (c) => {
            const res = await fetch(`/api/${c.slug}?${qs}`, { credentials: 'include', signal: ctrl.signal });
            if (!res.ok) return [] as QuickItem[];
            const data = (await res.json()) as { docs?: { id: number | string; title?: string }[] };
            return (data.docs ?? []).map((d) => ({
              id: `doc:${c.slug}:${d.id}`,
              title: d.title || `#${d.id}`,
              subtitle: lang === 'en' ? c.en : c.ar,
              href: `/admin/collections/${c.slug}/${d.id}`,
              kind: 'content' as const,
            }));
          }),
        );
        if (!ctrl.signal.aborted) setContentHits(results.flat().slice(0, 8));
      } catch {
        if (!ctrl.signal.aborted) setContentHits([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, lang]);

  const allHits = useMemo(() => [...sectionHits, ...contentHits], [sectionHits, contentHits]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, allHits.length]);

  const navigateTo = (href: string) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!allHits.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % allHits.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + allHits.length) % allHits.length);
    } else if (e.key === 'Enter' && allHits[activeIdx]) {
      e.preventDefault();
      navigateTo(allHits[activeIdx].href);
    }
  };

  const placeholder = lang === 'en' ? 'Quick search…' : 'بحث سريع في الأقسام والمحتوى…';
  const showDropdown = open && query.trim().length > 0;

  return (
    <div className="hc-nav-search" ref={boxRef}>
      <div className="hc-nav-search__field">
        <span className="hc-nav-search__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          spellCheck={false}
        />
        <kbd className="hc-nav-search__kbd" aria-hidden="true">⌘K</kbd>
      </div>
      {showDropdown ? (
        <div className="hc-nav-search__results" role="listbox" aria-label={placeholder}>
          {allHits.length > 0 ? (
            allHits.map((item, idx) => (
              <Link
                key={item.id}
                href={item.href}
                role="option"
                aria-selected={idx === activeIdx}
                className={`hc-nav-search__item ${idx === activeIdx ? 'is-active' : ''}`}
                onClick={() => { setOpen(false); setQuery(''); }}
              >
                <span className="hc-nav-search__title">{item.title}</span>
                <span className={`hc-nav-search__badge hc-nav-search__badge--${item.kind}`}>{item.subtitle}</span>
              </Link>
            ))
          ) : (
            <p className="hc-nav-search__empty">
              {loading
                ? (lang === 'en' ? 'Searching…' : 'جاري البحث…')
                : (lang === 'en' ? 'No matching sections or items' : 'لا توجد أقسام أو مواد مطابقة')}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
};
