import { sql } from '@payloadcms/db-sqlite';
import type { RawDb } from './book-records.ts';
import { authorKey } from '../lib/arabic.ts';
import { youtubeId } from '../lib/media-links.ts';
import { ADDED_PAGES, ADDED_POSTS, FORUM_DATES, ISSUE_DATES, LOOSE_ARTICLE_DATES, VIDEO_DATES, VIDEO_LINKS } from './legacy-db-data.ts';

/**
 * What the Center's export of the old database adds to the crawled content: items the old site could not render, real publication
 * dates, and the old site's conference pages. Runs from a migration (live database) and from the seeder (fresh one).
 * Idempotent, and it never overrides an editor: anything edited by hand (`edited`) or already present stays as it is.
 */
export interface LegacyDbReport {
  posts: number;
  /** items staff had already typed in by hand: given their old id, not added again */
  linked: number;
  pages: number;
  dates: number;
  videos: number;
}

const one = async (db: RawDb, q: ReturnType<typeof sql>): Promise<Record<string, unknown> | undefined> => ((await db.all(q as never)) as Record<string, unknown>[])[0];
const touched = async (db: RawDb): Promise<number> => Number((await one(db, sql`SELECT changes() AS n`))?.n ?? 0);
/** rows an editor has not touched */
const UNTOUCHED = sql.raw("source = 'legacy' AND COALESCE(edited, 0) = 0");

async function addPost(db: RawDb, p: (typeof ADDED_POSTS)[number], now: string): Promise<'added' | 'linked' | false> {
  if (p.type !== 'news' && p.type !== 'article') return false; // the only types the export adds
  const table = sql.raw(p.type === 'news' ? 'news' : 'articles');
  const locales = sql.raw(p.type === 'news' ? 'news_locales' : 'articles_locales');
  if (await one(db, sql`SELECT id FROM ${table} WHERE legacy_id = ${p.id}`)) return false;
  // staff sometimes typed an old-site item in by hand while both sites were edited: give that copy the old id (its old link then
  // leads to it) instead of adding a second one. Its text stays the editor's.
  const twin = await one(db, sql`SELECT t.id FROM ${table} t JOIN ${locales} l ON l._parent_id = t.id AND l._locale = 'ar'
    WHERE t.legacy_id IS NULL AND trim(l.title) = ${p.title.trim()} ORDER BY t.id LIMIT 1`);
  if (twin) {
    await db.run(sql`UPDATE ${table} SET legacy_id = ${p.id}, legacy_url = ${p.legacyUrl} WHERE id = ${Number(twin.id)}` as never);
    return 'linked';
  }
  await db.run(sql`INSERT INTO ${table} (status, published_at, date_precision, legacy_id, legacy_url, source, cover_url, updated_at, created_at)
    VALUES ('published', ${p.publishedAt}, ${p.datePrecision}, ${p.id}, ${p.legacyUrl}, 'legacy', ${p.cover}, ${now}, ${now})` as never);
  const id = Number((await one(db, sql`SELECT id FROM ${table} WHERE legacy_id = ${p.id}`))?.id);
  if (p.type === 'news') {
    await db.run(sql`INSERT INTO news_locales (title, excerpt, body, cover_alt, dateline, _locale, _parent_id)
      VALUES (${p.title}, ${p.excerpt}, ${p.body}, ${p.coverAlt || null}, ${p.fields.dateline ?? null}, 'ar', ${id})` as never);
    return 'added';
  }
  await db.run(sql`INSERT INTO ${locales} (title, excerpt, body, cover_alt, _locale, _parent_id) VALUES (${p.title}, ${p.excerpt}, ${p.body}, ${p.coverAlt || null}, 'ar', ${id})` as never);
  const category = p.terms[0]?.name;
  if (category) await db.run(sql`UPDATE articles SET category_id = (SELECT c._parent_id FROM categories_locales c WHERE c._locale = 'ar' AND c.name = ${category} LIMIT 1) WHERE id = ${id}` as never);
  const issue = p.data.magazine_id as number | undefined;
  if (issue) await db.run(sql`UPDATE articles SET magazine_id = (SELECT id FROM magazines WHERE legacy_id = ${issue}) WHERE id = ${id}` as never);
  for (const [i, name] of p.authors.entries()) {
    const author = await one(db, sql`SELECT id FROM authors WHERE name_key = ${authorKey(name)}`);
    if (author) await db.run(sql`INSERT INTO articles_rels ("order", parent_id, path, authors_id) VALUES (${i + 1}, ${id}, 'authors', ${Number(author.id)})` as never);
  }
  return 'added';
}

/**
 * News added from the export before it split the dateline («المكلا / إعلام المركز») off the body, as the crawl always did, kept it
 * as the body's first line; two brought over by hand lost it. Gives those rows the field and the body without it, as a fresh seed
 * has them. Only untouched imported rows without a dateline. Returns their ids.
 */
export async function applyLegacyDatelines(db: RawDb): Promise<number[]> {
  const fixed: number[] = [];
  for (const p of ADDED_POSTS) {
    if (p.type !== 'news' || !p.fields.dateline) continue;
    const row = await one(db, sql`SELECT n.id FROM news n JOIN news_locales l ON l._parent_id = n.id AND l._locale = 'ar'
      WHERE n.legacy_id = ${p.id} AND n.source = 'legacy' AND COALESCE(n.edited, 0) = 0 AND l.dateline IS NULL`);
    if (!row) continue;
    await db.run(sql`UPDATE news_locales SET dateline = ${p.fields.dateline}, body = ${p.body}, excerpt = ${p.excerpt} WHERE _locale = 'ar' AND _parent_id = ${Number(row.id)}` as never);
    fixed.push(Number(row.id));
  }
  return fixed;
}

export async function applyLegacyDb(db: RawDb): Promise<LegacyDbReport> {
  const report: LegacyDbReport = { posts: 0, linked: 0, pages: 0, dates: 0, videos: 0 };
  // an empty database is about to be seeded: the seeder calls this again afterwards
  if (!(await one(db, sql`SELECT id FROM magazines WHERE source = 'legacy' LIMIT 1`))) return report;
  const now = new Date().toISOString();

  for (const p of ADDED_POSTS) {
    const done = await addPost(db, p, now);
    if (done === 'added') report.posts++;
    else if (done === 'linked') report.linked++;
  }

  // issues first: the articles in an issue take its date, as they did when that date was only the cover's upload month
  for (const [id, date] of Object.entries(ISSUE_DATES)) {
    await db.run(sql`UPDATE magazines SET published_at = ${date}, date_precision = 'month' WHERE legacy_id = ${Number(id)} AND ${UNTOUCHED} AND COALESCE(substr(published_at, 1, 10), '') <> ${date}` as never);
    report.dates += await touched(db);
  }
  await db.run(sql`UPDATE articles SET date_precision = 'month', published_at = (SELECT m.published_at FROM magazines m WHERE m.id = articles.magazine_id)
    WHERE magazine_id IS NOT NULL AND ${UNTOUCHED}
      AND EXISTS (SELECT 1 FROM magazines m WHERE m.id = articles.magazine_id AND m.published_at IS NOT NULL AND m.published_at <> COALESCE(articles.published_at, ''))` as never);
  report.dates += await touched(db);
  for (const [id, date] of Object.entries(LOOSE_ARTICLE_DATES)) {
    await db.run(sql`UPDATE articles SET published_at = ${date}, date_precision = 'month' WHERE legacy_id = ${Number(id)} AND magazine_id IS NULL AND ${UNTOUCHED} AND (date_precision = 'estimated' OR published_at IS NULL)` as never);
    report.dates += await touched(db);
  }
  // only dates that were interpolated from neighbouring ids ('estimated', never shown) are replaced
  for (const [table, dates] of [['forum_events', FORUM_DATES], ['videos', VIDEO_DATES]] as const) {
    for (const [id, date] of Object.entries(dates)) {
      await db.run(sql`UPDATE ${sql.raw(table)} SET published_at = ${date}, date_precision = 'day' WHERE legacy_id = ${Number(id)} AND ${UNTOUCHED} AND date_precision = 'estimated'` as never);
      report.dates += await touched(db);
    }
  }

  for (const [id, link] of Object.entries(VIDEO_LINKS)) {
    if (youtubeId(link)) continue; // the crawl had these
    await db.run(sql`UPDATE videos SET embed_url = ${link} WHERE legacy_id = ${Number(id)} AND COALESCE(embed_url, '') = '' AND COALESCE(youtube_id, '') = ''` as never);
    report.videos += await touched(db);
  }

  for (const page of ADDED_PAGES) {
    if (await one(db, sql`SELECT id FROM pages WHERE slug = ${page.slug}`)) continue;
    await db.run(sql`INSERT INTO pages (slug, status, updated_at, created_at) VALUES (${page.slug}, 'published', ${now}, ${now})` as never);
    await db.run(sql`INSERT INTO pages_locales (title, body, _locale, _parent_id) VALUES (${page.title}, ${page.body}, 'ar', (SELECT id FROM pages WHERE slug = ${page.slug}))` as never);
    report.pages++;
  }
  return report;
}
