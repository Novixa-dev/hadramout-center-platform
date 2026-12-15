'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth, useConfig, useNav, useTranslation } from '@payloadcms/ui';
import { usePathname } from 'next/navigation';
import { dockStrings, fill } from '../i18n.ts';
import { CREATE_ORDER, sectionBySlug } from '../sections.ts';
import { Icon } from '../icons.tsx';
import { useWaiting } from './Notifications.tsx';

/**
 * Phones only (custom.scss hides it from 768 px up): the five places staff go, within reach of the thumb on every admin page,
 * with «create» in the middle. It steps aside while something is being typed, so it never covers a field or the keyboard.
 * The sheet is a native modal <dialog>: focus stays in it, Escape and the backdrop close it.
 *
 * It also runs the sections menu as a phone drawer (custom.scss, up to 768 px): Payload makes the open menu a full-width grid
 * column that squeezes the page to nothing (and, in Arabic, pushes the menu itself off screen). There it slides over the page
 * instead, with a backdrop; Escape, the backdrop and ✕ close it (Payload closes it on navigation); focus goes into it and back.
 */
const PHONE = '(max-width: 768px)';
const isPhone = () => typeof window !== 'undefined' && window.matchMedia(PHONE).matches;

export function MobileDock() {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'ar';
  const t = dockStrings(lang);
  const { config } = useConfig();
  const { permissions } = useAuth();
  const { navOpen, setNavOpen } = useNav();
  const pathname = usePathname();
  const waiting = useWaiting();
  const sheet = useRef<HTMLDialogElement>(null);
  const title = useId();
  // in <body>: the header is a stacking context of its own, and the bar belongs above the page
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => sheet.current?.close(), [pathname]); // Payload closes the drawer on navigation itself
  useEffect(() => {
    if (!navOpen || !isPhone()) return;
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const page = document.querySelector<HTMLElement>('.template-default__wrap');
    if (page) page.inert = true;
    // after the drawer has painted visible (a hidden element cannot take focus)
    const raf = requestAnimationFrame(() => {
      for (const a of document.querySelectorAll<HTMLElement>('.nav--nav-open a[href]')) {
        a.focus({ preventScroll: true });
        if (document.activeElement === a) break;
      }
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      if (page) page.inert = false;
      back?.focus({ preventScroll: true });
    };
  }, [navOpen, setNavOpen]);
  if (!mounted) return null;

  // only what this person may create (a translation reviewer creates nothing)
  const may = permissions?.collections as Record<string, { create?: unknown } | undefined> | undefined;
  const create = CREATE_ORDER.flatMap((slug) => {
    const s = sectionBySlug(slug);
    return s?.one && may?.[slug]?.create ? [{ slug, icon: s.icon, label: s.one[lang] }] : [];
  });
  const admin = config.routes.admin;
  const n = waiting.total;
  // the backdrop goes next to the drawer: Payload isolates .template-default, so a backdrop in <body> would cover the drawer
  const frame = document.querySelector('.template-default');
  return createPortal(
    <>
      {navOpen && frame ? createPortal(<button type="button" className="hc-scrim" tabIndex={-1} aria-label={t.closeMenu} onClick={() => setNavOpen(false)} />, frame) : null}
      <nav className="hc-dock" aria-label={t.label}>
        <a href={admin} aria-current={pathname === admin ? 'page' : undefined}><Icon name="home" /><span>{t.home}</span></a>
        <button type="button" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}><Icon name="menu" /><span>{t.sections}</span></button>
        {create.length ? <button type="button" className="hc-dock__create" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}><Icon name="plus" /><span>{t.create}</span></button> : null}
        <a href={`${admin}#hc-inbox`}>
          <span className="hc-dock__icon"><Icon name="bell" />{n > 0 ? <span className="hc-dock__n" aria-hidden="true">{n > 99 ? '99+' : n}</span> : null}</span>
          <span>{t.inbox}</span>
          {n > 0 ? <span className="hc-sr"> ({fill(t.waiting, { n })})</span> : null}
        </a>
        <a href={`/${lang}`} target="_blank" rel="noopener"><Icon name="external" /><span>{t.site}</span></a>
      </nav>
      <dialog
        ref={sheet}
        className="hc-sheet"
        aria-labelledby={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close(); // the backdrop
        }}
      >
        <div className="hc-sheet__box">
          <div className="hc-sheet__head">
            <h2 id={title}>{t.sheet}</h2>
            <button type="button" className="hc-sheet__close" aria-label={t.close} onClick={() => sheet.current?.close()}><Icon name="close" /></button>
          </div>
          <ul className="hc-launch" role="list">
            {create.map((s) => <li key={s.slug}><a href={`${admin}/collections/${s.slug}/create`}><Icon name={s.icon} /><span>{s.label}</span></a></li>)}
          </ul>
        </div>
      </dialog>
    </>,
    document.body,
  );
}
