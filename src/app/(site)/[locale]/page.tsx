import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { absolute, isLocale, makeCtx, docHref } from '../../../lib/ctx.ts';
import { getSite, listAnnouncements, listTimeline } from '../../../lib/data.ts';
import { AnnouncementCard } from '../../../components/AnnouncementCard.tsx';
import { PromoSlot } from '../../../components/PromoSlot.tsx';
import { getTopics, latest, rowCount, topAuthors } from '../../../lib/facets.ts';
import { buildMetadata } from '../../../lib/seo.ts';
import { describe } from '../../../lib/seo-text.ts';
import { jsonLdString, siteJsonLd } from '../../../lib/jsonld.ts';
import { isSocialName } from '../../../components/Icon.tsx';
import { BookCard, Cover, EntryList, EventRow, IssueCard, SectionHead, Tile, VideoTile } from '../../../components/Cards.tsx';
import { searchLabels } from '../../../components/Shell.tsx';
import { VideoFacade } from '../../../components/client/VideoFacade.tsx';
import { youtubeId } from '../../../lib/media-links.ts';
import { SearchBox } from '../../../components/client/SearchBox.tsx';
import { Skyline } from '../../../components/Skyline.tsx';
import { Icon } from '../../../components/Icon.tsx';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  // `/nope.js` reaches this route as locale "nope.js"; without the guard getSite threw and a missing file answered 500, not 404
  if (!isLocale(locale)) return {};
  const ctx = makeCtx(locale);
  const site = await getSite(locale);
  const full = `${site.name} — ${ctx.t('home.hero.eyebrow')}`;
  const title = full.length <= 70 ? full : `${site.shortName || site.name} — ${ctx.t('home.hero.eyebrow')}`;
  return buildMetadata({ ctx, path: '/', title, absoluteTitle: true, description: describe(site.description, site.tagline, ctx.t('home.hero.lead')), card: { key: 'home' } });
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ctx = makeCtx(locale);
  const { t, href, lang } = ctx;
  const [site, counts, issues, articles, news, books, upcoming, recentEvents, forum, videos, recorded, topics, authors, timeline, announcements] = await Promise.all([
    getSite(locale),
    Promise.all((['article', 'book', 'magazine', 'event', 'forum', 'news'] as const).map(rowCount)),
    latest('magazine', locale, 8),
    latest('article', locale, 6),
    latest('news', locale, 4),
    latest('book', locale, 10),
    latest('event', locale, 5, { when: 'upcoming', sort: 'oldest' }),
    latest('event', locale, 5),
    latest('forum', locale, 4),
    latest('video', locale, 3),
    latest('forum', locale, 1, { withVideo: true }),
    getTopics(locale),
    topAuthors(locale, 14),
    listTimeline(locale),
    listAnnouncements(locale, { only: 'home', limit: 3 }),
  ]);
  const [nArticles, nBooks, nIssues, nEvents, _nForum, nNews] = counts;
  const issue = issues[0];
  const events = upcoming.length ? upcoming : recentEvents;
  // the newest forum meeting that was recorded: «إبراز منتدى عميد الوفاء مع الفيديو» (the Center's meeting, 2026-11-28)
  const recording = youtubeId(recorded[0]?.youtubeId as string | null | undefined);
  const forumVideo = recorded[0] && recording ? { doc: recorded[0], yt: recording } : null;
  const roots = topics.roots.filter((r) => r.total > 0 && r.children.length > 0).slice(0, 8);
  const fmt = new Intl.NumberFormat('en');

  const stats: [string, number, string][] = [
    ['/articles', nArticles, t('home.stats.articles')],
    ['/books', nBooks, t('home.stats.books')],
    ['/magazines', nIssues, t('home.stats.issues')],
    ['/events', nEvents, t('home.stats.events')],
    ['/news', nNews, t('home.stats.news')],
  ];
  const sameAs = Object.entries(site.social ?? {}).filter(([k, v]) => v && isSocialName(k)).map(([, v]) => v as string);
  const ld = siteJsonLd({ name: site.name, alternateName: site.shortName, origin: absolute(''), logo: absolute('/icons/icon-512.png'), description: describe(site.description), email: site.email, address: site.address, sameAs, lang: lang.code });
  const fmtYear = (y: number) => (y < 0 ? `${Math.abs(y)} ${t('timeline.bce')}` : String(y));

  return (
    <>
      <section className="hero pattern" aria-labelledby="hero-h">
        <div className="container hero__grid">
          <div className="hero__inner">
            <p className="eyebrow">{t('home.hero.eyebrow')}</p>
            <h1 id="hero-h">{t('home.hero.title')}</h1>
            <p className="hero__lead">{t('home.hero.lead')}</p>
            <SearchBox action={href('/search')} lang={lang.code} labels={searchLabels(ctx)} size="lg" />
            <nav className="hero__chips" aria-label={t('home.quick.title')}>
              {([['/articles', 'nav.articles'], ['/books', 'nav.books'], ['/magazines', 'nav.magazines'], ['/topics', 'nav.topics'], ['/timeline', 'nav.timeline']] as const).map(([path, key]) => (
                <Link key={path} className="chip chip--glass" href={href(path)}>{t(key)}</Link>
              ))}
            </nav>
          </div>
          {issue ? (
            <Link className="hero__feature" href={docHref(ctx, 'magazine', issue.id)}>
              <span className="hero__feature-cover"><Cover doc={issue} sizes="104px" priority decorative /></span>
              <span className="hero__feature-text">
                <span className="eyebrow">{t('home.latestIssue')}</span>
                <strong>{t('meta.issue', { n: Number(issue.issueNumber ?? 0) })}</strong>
                <span className="hero__feature-cta">{t('home.readIssue')} <Icon name="arrow" /></span>
              </span>
            </Link>
          ) : null}
        </div>
        <Skyline className="hero__skyline" />
      </section>

      <div className="strip">
        <div className="container">
          <ul className="stats" aria-label={site.shortName ?? site.name}>
            {stats.map(([path, n, label]) => (
              <li key={path}>
                <Link href={href(path)}>
                  <strong>{fmt.format(n)}</strong> <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {announcements.length ? (
        <section className="section section--tight" aria-labelledby="announcements-h">
          <div className="container">
            <SectionHead title={t('announcements.home')} id="announcements-h" href={href('/announcements')} more={t('announcements.more')} as="h2" />
            <div className="announce-row">
              {announcements.map((a) => <AnnouncementCard key={a.id} ctx={ctx} item={a} host={new URL(absolute('')).host} compact />)}
            </div>
          </div>
        </section>
      ) : null}

      <PromoSlot ctx={ctx} page="home" />

      <section className="section section--tight">
        <div className="container split">
          <div>
            <SectionHead title={t('home.latestNews')} href={href('/news')} more={t('home.news.more')} />
            {news.length ? (
              <div className="stack-list">
                <Tile ctx={ctx} doc={news[0]!} type="news" lead eager />
                {news.slice(1).map((d) => <Tile key={d.id} ctx={ctx} doc={d} type="news" row />)}
              </div>
            ) : null}
          </div>
          <div>
            <SectionHead title={upcoming.length ? t('home.upcoming') : t('home.events')} href={href('/events')} more={t('section.viewAll')} as="h2" />
            <div>{events.map((d) => <EventRow key={d.id} ctx={ctx} doc={d} type="event" />)}</div>
          </div>
        </div>
      </section>

      {forum.length ? (
        <section className="section section--tight cv section--tint" aria-labelledby="forum-h">
          <div className="container">
            <SectionHead title={t('home.forum')} id="forum-h" href={href('/forum')} more={t('section.viewAll')} lead={t('home.forum.lead')} />
            <div className={forumVideo ? 'split split--even' : undefined}>
              {forumVideo ? (
                <div className="forum-video">
                  <VideoFacade youtubeId={forumVideo.yt} title={forumVideo.doc.title} label={t('video.play')} poster={`https://i.ytimg.com/vi/${forumVideo.yt}/hqdefault.jpg`} />
                  <p className="forum-video__title"><Link href={docHref(ctx, 'forum', forumVideo.doc.id)}>{forumVideo.doc.title}</Link></p>
                </div>
              ) : null}
              <div>{forum.filter((d) => d.id !== forumVideo?.doc.id).slice(0, 3).map((d) => <EventRow key={d.id} ctx={ctx} doc={d} type="forum" />)}</div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section section--tight cv section--tint">
        <div className="container">
          <SectionHead title={t('home.topics')} href={href('/topics')} more={t('home.topics.more')} lead={t('home.topics.lead')} />
          <div className="topic-grid">
            {roots.map((r) => (
              <article key={r.id} className="topic-card">
                <p className="topic-card__count">{t('topics.count', { count: r.total })}</p>
                <h3><Link href={href(`/topics/${r.id}`)}>{r.name}</Link></h3>
                <ul aria-label={t('topics.sub')}>
                  {r.children.filter((c) => c.own > 0).slice(0, 4).map((c) => <li key={c.id}><Link href={href(`/topics/${c.id}`)}>{c.name}</Link></li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight cv">
        <div className="container split split--even">
          <div>
            <SectionHead title={t('home.latestArticles')} href={href('/articles')} more={t('section.viewAll')} />
            <EntryList ctx={ctx} docs={articles} type="article" />
          </div>
          <div>
            <SectionHead title={t('home.authors')} href={href('/authors')} more={t('home.authors.more')} />
            <ul className="authors-cloud">
              {authors.map((a) => (
                <li key={a.id}><Link className="chip chip--lg chip--outline" href={href(`/authors/${a.id}`)}>{a.name} <small>{a.count}</small></Link></li>
              ))}
            </ul>
            {timeline.length ? (
              <div style={{ marginBlockStart: 'var(--space-8)' }}>
                <SectionHead title={t('home.timeline')} href={href('/timeline')} more={t('home.timeline.more')} />
                <ol className="stack-list" style={{ listStyle: 'none', padding: 0 }}>
                  {timeline.slice(0, 3).map((e) => (
                    <li key={e.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(5.5rem, auto) 1fr', gap: '1rem', alignItems: 'baseline' }}>
                      <strong style={{ color: 'var(--accent-text)', fontVariantNumeric: 'tabular-nums' }}>{fmtYear(e.yearFrom)}</strong>
                      <span>{e.title}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="section section--tight cv section--tint">
        <div className="container">
          <SectionHead title={t('home.issues')} href={href('/magazines')} more={t('section.viewAll')} />
          <div className="shelf shelf--issues">
            {issues.map((d) => <IssueCard key={d.id} ctx={ctx} doc={d} />)}
          </div>
        </div>
      </section>

      <section className="section section--tight cv">
        <div className="container">
          <SectionHead title={t('home.books')} href={href('/books')} more={t('section.viewAll')} />
          <div className="shelf">
            {books.map((d) => <BookCard key={d.id} ctx={ctx} doc={d} />)}
          </div>
        </div>
      </section>

      {videos.length ? (
        <section className="section section--tight cv section--tint">
          <div className="container">
            <SectionHead title={t('home.videos')} href={href('/videos')} more={t('section.viewAll')} />
            <div className="grid">
              {videos.map((d) => <VideoTile key={d.id} ctx={ctx} doc={d} />)}
            </div>
          </div>
        </section>
      ) : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(ld) }} />
    </>
  );
}
