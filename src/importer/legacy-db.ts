import { DatabaseSync } from 'node:sqlite';
import { parse } from 'node-html-parser';
import { cleanLegacyBody, LEGACY_BASE, SECTIONS, takeDateline, type PostType, type SnapshotPost } from './legacy.ts';
import { excerptFrom, htmlToText, sanitizeBody, sanitizeText } from '../lib/sanitize.ts';
import { splitAuthors } from '../lib/arabic.ts';

/**
 * Reads the Center's own export of the old site: a Cloudflare D1 (SQLite) dump. It is the authoritative copy: it holds pages the
 * old site failed to render, real publication dates, and whatever was published after our crawl (content/legacy-snapshot.json.gz).
 *
 * `entries.public_id` is the id in the old URLs, so it equals our `legacyId`: the two databases join on it without guessing.
 * Only public content is read. Staff accounts, the audit log and deploy history in the dump are never touched.
 */

const TYPE_OF: Record<string, PostType> = { news: 'news', articles: 'article', books: 'book', magazines: 'magazine', events: 'event', forum: 'forum', videos: 'video' };

export interface LegacyEntry {
  id: number;
  type: PostType;
  title: string;
  data: Record<string, unknown>;
  body: string;
  /** YYYY-MM-DD */
  date: string | null;
}

export interface LegacyPage {
  id: number;
  slug: string;
  title: string;
  body: string;
}

export interface LegacyDatabase {
  entries: Map<number, LegacyEntry>;
  pages: LegacyPage[];
  people: Map<number, string>;
  /** R2 key → address the file is known by on our side */
  media: Map<string, string>;
  pdfs: { count: number; bytes: number };
  files: { count: number; bytes: number };
  lastChange: string;
}

/** Files moved from files.hadramout.center to media.hadramout.center under new names; the old address is kept where one exists. */
const mediaAddress = (key: string, legacyUrl: string | null): string => legacyUrl ?? `https://media.hadramout.center/${key}`;

const day = (iso: string | null): string | null => (iso ? iso.slice(0, 10) : null);

export function readLegacyDump(sql: string): LegacyDatabase {
  const db = new DatabaseSync(':memory:');
  // newer `wrangler d1 export` files declare SQLite's own sequence table, which SQLite refuses to create (it makes it by itself)
  db.exec(sql.replace(/^CREATE TABLE IF NOT EXISTS "?sqlite_sequence"?\s*\([^)]*\);$/gim, ''));
  type R = Record<string, string | number | null>;
  const all = (q: string) => db.prepare(q).all() as R[];
  const out: LegacyDatabase = { entries: new Map(), pages: [], people: new Map(), media: new Map(), pdfs: { count: 0, bytes: 0 }, files: { count: 0, bytes: 0 }, lastChange: '' };
  for (const m of all('SELECT r2_key, legacy_url, mime, size FROM media')) {
    out.media.set(String(m.r2_key), mediaAddress(String(m.r2_key), m.legacy_url as string | null));
    const bucket = [out.files, ...(m.mime === 'application/pdf' ? [out.pdfs] : [])];
    for (const b of bucket) {
      b.count++;
      b.bytes += Number(m.size);
    }
  }
  for (const e of all("SELECT public_id, collection, slug, title, data, body, published_at, updated_at FROM entries WHERE status = 'published' AND deleted_at IS NULL")) {
    const id = Number(e.public_id);
    if (String(e.updated_at) > out.lastChange) out.lastChange = String(e.updated_at);
    if (e.collection === 'people') out.people.set(id, String(e.title));
    else if (e.collection === 'pages') out.pages.push({ id, slug: String(e.slug ?? ''), title: String(e.title), body: String(e.body) });
    const type = TYPE_OF[String(e.collection)];
    if (type) out.entries.set(id, { id, type, title: String(e.title), data: JSON.parse(String(e.data)) as Record<string, unknown>, body: String(e.body), date: day(e.published_at as string | null) });
  }
  db.close();
  return out;
}

/** The stored form of an old body: our file addresses, site links without the old host, no meeting credentials, sanitised. */
export function legacyBody(html: string, media: Map<string, string>): string {
  const rewired = html
    .replace(/https:\/\/media\.hadramout\.center\/([^"'\s<>)]+)/g, (url, key: string) => media.get(key) ?? media.get(safeDecode(key)) ?? url)
    .replace(/<\/?mark\b[^>]*>/g, '') // the old editor's yellow highlighter on headings
    .replace(/href="https?:\/\/(?:www\.)?hadramout\.center(\/[^"]*)?"/g, (_m, path: string | undefined) => `href="${path || '/'}"`);
  const root = cleanLegacyBody(parse(rewired));
  // a picture that only links to itself is a link with no name: keep the picture
  for (const a of root.querySelectorAll('a')) if (a.querySelector('img') && !a.text.trim()) a.replaceWith(...a.childNodes);
  return sanitizeBody(root.innerHTML);
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const ref = (v: unknown, key: 'entry' | 'media'): string | number | undefined => (v && typeof v === 'object' ? (v as Record<string, string | number>)[key] : undefined);

/** An old entry in the shape the snapshot uses, so it is stored by exactly the same rules. */
export function toSnapshotPost(e: LegacyEntry, db: LegacyDatabase): SnapshotPost {
  let body = legacyBody(e.body, db.media);
  const fields: Record<string, string> = {};
  if (e.type === 'news') {
    // as the crawl did: an opening «المكلا / إعلام المركز» is the dateline field, not body text
    const root = parse(body);
    const dateline = takeDateline(root);
    if (dateline) {
      fields.dateline = dateline;
      body = root.innerHTML.trim();
    }
  }
  const cover = ref(e.data.cover, 'media');
  const writers = (Array.isArray(e.data.writer) ? e.data.writer : []).map((w) => db.people.get(Number(ref(w, 'entry')))).filter((n): n is string => Boolean(n));
  const issue = ref(e.data.magazine, 'entry');
  return {
    id: e.id,
    type: e.type,
    status: 'published',
    title: sanitizeText(e.title),
    excerpt: excerptFrom(body),
    body,
    cover: cover ? (db.media.get(String(cover)) ?? null) : null,
    coverAlt: cover ? sanitizeText(e.title) : '',
    publishedAt: e.date,
    datePrecision: e.type === 'article' ? 'month' : 'day',
    fields,
    data: issue ? { magazine_id: Number(issue) } : {},
    legacyUrl: `${LEGACY_BASE}/${SECTIONS[e.type]}/${e.id}`,
    authors: writers.flatMap((w) => splitAuthors(w)),
    terms: e.type === 'article' && typeof e.data.subtitle === 'string' && e.data.subtitle ? [{ taxonomy: 'article_category', name: e.data.subtitle }] : [],
  };
}

export interface LegacyDiff {
  /** in the dump, not in our snapshot */
  added: SnapshotPost[];
  /** in our snapshot, gone from the dump */
  removed: number[];
  retitled: number[];
  rewritten: number[];
}

const words = (html: string) => htmlToText(html).replace(/\s+/g, '');

/** What a dump adds to (or changes in) the content we already hold. Bodies are compared as plain text; only types whose dump body is the whole body. */
export function diffLegacy(db: LegacyDatabase, snapshot: SnapshotPost[]): LegacyDiff {
  const mine = new Map(snapshot.map((p) => [p.id, p]));
  const d: LegacyDiff = { added: [], removed: [], retitled: [], rewritten: [] };
  for (const e of db.entries.values()) {
    const p = mine.get(e.id);
    if (!p) d.added.push(toSnapshotPost(e, db));
    else {
      if (words(p.title) !== words(e.title)) d.retitled.push(e.id);
      if (e.body && (e.type === 'news' || e.type === 'article' || e.type === 'forum')) {
        const a = words(p.body).length;
        const b = words(e.body).length;
        if (Math.abs(a - b) > Math.max(200, a * 0.05)) d.rewritten.push(e.id);
      }
    }
  }
  for (const id of mine.keys()) if (!db.entries.has(id)) d.removed.push(id);
  return d;
}
