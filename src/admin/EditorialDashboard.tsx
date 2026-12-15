import type { CollectionSlug, Payload, Where } from 'payload';
import { loadConfig } from '../config.ts';
import { dashboardStrings, fill, waitingLine } from './i18n.ts';
import { listUrl } from './links.ts';
import { ScholarlyNormalizerWidget } from './components/ScholarlyNormalizerWidget.tsx';
import { Icon, type IconName } from './icons.tsx';
import { queueByKey, queueHref } from './queues.ts';
import { since } from './since.ts';
import { CARD_SECTIONS, CREATE_ORDER, GROUPS, SECTIONS, sectionBySlug, type Section } from './sections.ts';
import { waitingCounts } from '../lib/waiting.ts';
import { CENTER_REVIEW } from './center-review.ts';

/**
 * The admin home (Payload's `views.dashboard`). Designed for a phone first, in the order of the work:
 * - who you are and, in one sentence, what is waiting
 * - what needs attention: rows only for queues with something in them
 * - create: the eight things staff make, one tap each
 * - the content sections as cards: how much is published, drafts to finish, when something was last added
 * - recent edits, then the rest of the admin, the tools and the translation budget
 * The DOM is in that order at every width; from 900 px the last parts sit two by two (container query on .hc-dash).
 * Every number is a real count run with the signed-in user's own access (overrideAccess: false).
 */

type Role = 'admin' | 'editor' | 'reviewer';
interface Props {
  payload: Payload;
  user?: { id?: number | string; name?: string; email?: string; role?: Role; collection?: string } | null;
  i18n?: { language?: string };
  visibleEntities?: { collections?: string[] };
}
type Recent = { slug: string; id: number | string; title: string; status?: string; updatedAt: string };
type Task = { key: string; icon: IconName; label: string; n: number; href: string; hint: string; upkeep?: boolean };

const GUIDE_URL = 'https://github.com/Novixa-dev/hadramout-center-platform/blob/master/docs/06-handover/admin-guide-ar.md';
const RECENT = 6;

export async function EditorialDashboard({ payload, user, i18n, visibleEntities }: Props) {
  if (!user) return null;
  const lang = i18n?.language === 'en' ? 'en' : 'ar';
  const t = dashboardStrings(lang);
  const role: Role = user.role ?? 'editor';
  const staff = role !== 'reviewer';
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
  const nf = new Intl.NumberFormat(locale);
  const day = new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Aden' });
  const now = new Date();
  const asUser = { user: user as never, overrideAccess: false } as const;
  const visible = (s: Section) => visibleEntities?.collections?.includes(s.slug) ?? true;

  const count = (collection: string, where: Where): Promise<number | null> =>
    payload.count({ collection: collection as CollectionSlug, where, ...asUser }).then((r) => r.totalDocs, () => null);
  const newest = (s: Section): Promise<string | null> => {
    if (!s.date) return Promise.resolve(null);
    const field = s.date;
    return payload
      .find({ collection: s.slug as CollectionSlug, where: { and: [{ status: { equals: 'published' } }, { [field]: { exists: true } }] }, sort: `-${field}`, limit: 1, depth: 0, select: { [field]: true } as never, ...asUser })
      .then((r) => ((r.docs[0] as unknown as Record<string, string> | undefined)?.[field] ?? null), () => null);
  };
  const edited = (s: Section): Promise<Recent[]> =>
    payload
      .find({ collection: s.slug as CollectionSlug, sort: '-updatedAt', limit: RECENT, depth: 0, locale: 'ar', select: { title: true, status: true, updatedAt: true } as never, ...asUser })
      .then((r) => (r.docs as unknown as { id: number; title?: string; status?: string; updatedAt: string }[]).map((d) => ({ slug: s.slug, id: d.id, title: d.title || t.untitled, status: d.status, updatedAt: d.updatedAt })), () => []);

  // publishing activity: items published per month over the last 12 months (news, articles, events), for the chart
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1)));
  const activitySections = ['news', 'articles', 'events'].map((slug) => sectionBySlug(slug)).filter((s): s is Section => Boolean(s?.date) && visible(s as Section));
  const activityP = staff
    ? Promise.all(
        months.map(async (from, i) => {
          const to = i < 11 ? months[i + 1] : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
          const per = await Promise.all(
            activitySections.map((sec) => count(sec.slug, { and: [{ status: { equals: 'published' } }, { [sec.date as string]: { greater_than_equal: from.toISOString() } }, { [sec.date as string]: { less_than: to.toISOString() } }] })),
          );
          return { from, per: per.map((n) => n ?? 0) };
        }),
      )
    : Promise.resolve(null);
  const cardSections = CARD_SECTIONS.filter(visible);
  const pages = sectionBySlug('pages');
  // the queues visitors wait on: the same counts as the header's bell and the sidebar's inbox (src/admin/queues.ts)
  const [queues, uncategorised, cards, recentLists, usage] = await Promise.all([
    waitingCounts(payload, user as never),
    staff ? count('articles', { and: [{ status: { equals: 'published' } }, { category: { exists: false } }] }) : null,
    Promise.all(
      cardSections.map(async (section) => {
        const [published, draft, last] = await Promise.all([count(section.slug, { status: { equals: 'published' } }), count(section.slug, { status: { equals: 'draft' } }), newest(section)]);
        return { section, published, draft, last };
      }),
    ),
    Promise.all([...cardSections, ...(pages ? [pages] : [])].map(edited)),
    payload
      .find({ collection: 'translation-usage', where: { day: { equals: now.toISOString().slice(0, 10) } }, limit: 20, depth: 0, ...asUser })
      .then((r) => (r.docs as unknown as { charsIn?: number }[]).reduce((n, d) => n + (d.charsIn ?? 0), 0), () => null),
  ]);

  const activity = await activityP;
  const recent = recentLists.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, RECENT);
  const limit = loadConfig().translation.dailyCharLimit;

  // `upkeep` is the editors' own backlog (articles without a topic): listed, but not counted as people waiting for an answer
  const waiting: Task[] = queues.flatMap(({ key, n }) => {
    const q = queueByKey(key);
    return q && n ? [{ key, icon: q.icon, label: t[q.label], n, href: queueHref(q), hint: t[q.hint] }] : [];
  });
  const tasks: Task[] = [
    ...waiting,
    ...(uncategorised ? [{ key: 'uncat', icon: 'tag' as const, label: t.uncategorised, n: uncategorised, href: listUrl('articles', { category: { exists: 'false' }, status: { equals: 'published' } }), hint: t.uncategorisedHint, upkeep: true }] : []),
  ];
  const waitingTotal = waiting.reduce((sum, task) => sum + task.n, 0);

  const statusLabel = (s?: string) => (s === 'published' ? t.published : s === 'archived' ? t.archived : t.draft);
  const head = (id: string, title: string) => <h2 id={id} className="hc-sec__title">{title}</h2>;
  const chip = (s: Section) => <li key={s.slug}><a className="hc-chip" href={listUrl(s.slug)}><Icon name={s.icon} /><span>{s.label[lang]}</span></a></li>;

  return (
    <main className="hc-dash-page gutter--left gutter--right">
      <div className="hc-dash">
        {/* A div, not <header>: Payload's app header is already the page's banner landmark. */}
        <div className="hc-head">
          <p className="hc-head__meta">
            <span>{day.format(now)}</span>
            <span className={`hc-badge hc-badge--${role}`}>{role === 'admin' ? t.roleAdmin : role === 'reviewer' ? t.roleReviewer : t.roleEditor}</span>
          </p>
          <h1 className="hc-dash__title">{fill(t.greeting, { name: user.name || user.email || '' })}</h1>
          <p className={`hc-mast__line${staff && !waitingTotal ? ' hc-mast__line--clear' : ''}`}>
            {staff && !waitingTotal ? <Icon name="check" /> : null}
            <span>{staff ? waitingLine(lang, waitingTotal, (n) => nf.format(n)) : t.leadReviewer}</span>
          </p>
        </div>

        <section aria-labelledby="hc-inbox" className="hc-sec">
          {head('hc-inbox', t.attention)}
          {tasks.length ? (
            <ul className="hc-rows" role="list">
              {tasks.map((task) => (
                <li key={task.key}>
                  <a href={task.href} className={`hc-row${task.upkeep ? ' hc-row--quiet' : ''}`} data-key={task.key} data-count={task.n}>
                    <span className="hc-tile">{nf.format(task.n)}</span>
                    <span className="hc-row__text">
                      <span className="hc-row__title">{task.label}</span>
                      <span className="hc-row__hint">{task.hint}</span>
                    </span>
                    <span className="hc-row__go"><Icon name="chevron" /></span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hc-empty">{t.allClear}</p>
          )}
        </section>

        {activity ? (
          <section aria-labelledby="hc-activity" className="hc-sec">
            {head('hc-activity', t.activity)}
            <ActivityChart
              data={activity.map((m) => ({ label: new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(m.from), full: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(m.from), per: m.per }))}
              series={activitySections.map((sec) => sec.label[lang])}
              nf={(n) => nf.format(n)}
              caption={t.activityHint}
            />
          </section>
        ) : null}

        {staff ? (
          <section aria-labelledby="hc-review" className="hc-sec">
            <details className="hc-review">
              <summary>
                <h2 id="hc-review" className="hc-sec__title">{t.centerReview} <span className="hc-review__n">{nf.format(CENTER_REVIEW.length)}</span></h2>
              </summary>
              <p className="hc-row__hint">{t.centerReviewLead}</p>
              <ul className="hc-rows" role="list">
                {CENTER_REVIEW.map((item, i) => (
                  <li key={item.key}>
                    <a href={item.href} className="hc-row hc-row--quiet" data-review={item.key} {...(item.href.startsWith('/admin') ? {} : { target: '_blank', rel: 'noopener' })}>
                      <span className="hc-tile">{nf.format(i + 1)}</span>
                      <span className="hc-row__text">
                        <span className="hc-row__title">{item.label[lang]}</span>
                        <span className="hc-row__hint">{item.hint[lang]}</span>
                      </span>
                      <span className="hc-row__go"><Icon name="chevron" /></span>
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          </section>
        ) : null}

        {staff ? (
          <section aria-labelledby="hc-create" className="hc-sec">
            {head('hc-create', t.quickActions)}
            <ul className="hc-launch" role="list">
              {CREATE_ORDER.map((slug) => {
                const s = sectionBySlug(slug);
                return s?.one ? <li key={slug}><a href={`/admin/collections/${slug}/create`}><Icon name={s.icon} /><span>{s.one[lang]}</span></a></li> : null;
              })}
            </ul>
          </section>
        ) : null}

        <div className="hc-dash__cols">
          <section aria-labelledby="hc-sections" className="hc-sec">
            {head('hc-sections', t.sections)}
            {(['media', 'publishing'] as const).map((group) => (
              <div key={group} className="hc-group">
                <h3 className="hc-group__title" id={`hc-group-${group}`}>{GROUPS[group][lang]}</h3>
                <ul className="hc-cards" role="list" aria-labelledby={`hc-group-${group}`}>
                  {cards.filter((c) => c.section.group === group).map(({ section: s, published, draft, last }) => (
                    <li key={s.slug} className="hc-card" data-section={s.slug} data-published={published ?? undefined} data-drafts={draft ?? undefined}>
                      <a className="hc-card__link" href={listUrl(s.slug)}>
                        <span className="hc-card__icon"><Icon name={s.icon} /></span>
                        <span className="hc-card__n">{published === null ? '—' : nf.format(published)}</span>
                        <span className="hc-card__name">{s.label[lang]}</span>
                        <span className="hc-card__last">{last ? fill(t.sectionLast, { when: since(last, lang, now) }) : published ? '' : t.sectionNone}</span>
                      </a>
                      {draft ? <a className="hc-card__drafts" href={listUrl(s.slug, { status: { equals: 'draft' } })}>{fill(t.sectionDrafts, { n: nf.format(draft) })}</a> : null}
                      {staff ? <a className="hc-add" href={`/admin/collections/${s.slug}/create`} aria-label={fill(t.sectionAdd, { label: s.one?.[lang] ?? s.label[lang] })} title={fill(t.sectionAdd, { label: s.one?.[lang] ?? s.label[lang] })}><Icon name="plus" /></a> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section aria-labelledby="hc-recent" className="hc-sec">
            {head('hc-recent', t.recent)}
            {recent.length ? (
              <ol className="hc-recent" role="list">
                {recent.map((r) => (
                  <li key={`${r.slug}-${r.id}`}>
                    <a href={`/admin/collections/${r.slug}/${r.id}`} className="hc-recent__title" dir="auto">{r.title}</a>
                    <span className="hc-recent__meta">
                      <span className={`hc-status hc-status--${r.status ?? 'draft'}`}>{statusLabel(r.status)}</span>
                      <span>{sectionBySlug(r.slug)?.label[lang]}</span>
                      <time dateTime={r.updatedAt}>{since(r.updatedAt, lang, now)}</time>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="hc-empty">{t.recentEmpty}</p>
            )}
          </section>
        </div>

        <div className="hc-dash__cols">
          <nav aria-labelledby="hc-manage" className="hc-sec hc-quick">
            {head('hc-manage', t.manage)}
            <ul className="hc-chips" role="list">
              {SECTIONS.filter((s) => (s.group === 'site' || s.group === 'requests') && visible(s)).map(chip)}
              {staff ? <li><a className="hc-chip" href="/admin/globals/site"><Icon name="settings" /><span>{t.settings}</span></a></li> : null}
              {role === 'admin' ? SECTIONS.filter((s) => s.slug === 'users').map(chip) : null}
              {role === 'admin' ? <li><a className="hc-chip" href="/admin/backups"><Icon name="clock" /><span>{t.backups}</span></a></li> : null}
              <li><a className="hc-chip" href="/admin/account"><Icon name="user" /><span>{t.profile}</span></a></li>
              <li><a className="hc-chip" href={GUIDE_URL} target="_blank" rel="noopener"><Icon name="book" /><span>{t.guide}</span><span className="hc-sr"> {t.newWindow}</span></a></li>
            </ul>
          </nav>

          <section aria-labelledby="hc-tools" className="hc-sec">
            {head('hc-tools', t.tools)}
            <details className="hc-tool">
              <summary><Icon name="check" /><span>{t.scholarlyAssistTitle}</span></summary>
              <ScholarlyNormalizerWidget lang={lang} />
            </details>
            {usage !== null ? (
              <p className="hc-meter-label">
                {t.translation}: {usage > 0 && limit > 0 ? fill(t.translationUsed, { used: nf.format(usage), limit: nf.format(limit) }) : t.translationNone}
                {usage > 0 && limit > 0 ? (
                  <meter className="hc-meter" min={0} max={limit} low={limit * 0.7} high={limit * 0.9} optimum={0} value={Math.min(usage, limit)} aria-label={t.translation}>
                    {Math.round((usage / limit) * 100)}%
                  </meter>
                ) : null}
              </p>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  );
}


/** Items published per month (stacked by section): CSS columns that keep their text size on a phone; the numbers are also in a table for screen readers. */
function ActivityChart({ data, series, nf, caption }: { data: { label: string; full: string; per: number[] }[]; series: string[]; nf: (n: number) => string; caption: string }) {
  const totals = data.map((d) => d.per.reduce((a, b) => a + b, 0));
  const max = Math.max(1, ...totals);
  return (
    <figure className="hc-chart">
      <div className="hc-chart__plot" aria-hidden="true">
        {data.map((d, i) => (
          <div key={i} className="hc-chart__col" title={`${d.full}: ${nf(totals[i])} — ${series.map((s, k) => `${s} ${nf(d.per[k])}`).join(' · ')}`}>
            <span className="hc-chart__v">{totals[i] ? nf(totals[i]) : ''}</span>
            <span className="hc-chart__bar" style={{ blockSize: `${(totals[i] / max) * 100}%` }}>
              {d.per.map((v, k) => (v ? <i key={k} data-k={k} style={{ flexGrow: v }} /> : null))}
            </span>
            <span className="hc-chart__m">{d.label}</span>
          </div>
        ))}
      </div>
      <figcaption>
        <span>{caption}</span>
        <span className="hc-chart__legend">
          {series.map((s, k) => (
            <span key={s}><i data-k={k} aria-hidden="true" />{s}</span>
          ))}
        </span>
      </figcaption>
      {/* a table ignores a 1 px width, so the hiding box is a div around it (the bare table widened an English phone page) */}
      <div className="hc-sr">
        <table>
          <caption>{caption}</caption>
          <thead><tr><td />{series.map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead>
          <tbody>{data.map((d, i) => <tr key={i}><th scope="row">{d.full}</th>{d.per.map((v, k) => <td key={k}>{nf(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </figure>
  );
}
