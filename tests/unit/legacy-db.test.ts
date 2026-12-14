import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { diffLegacy, legacyBody, readLegacyDump } from '../../src/importer/legacy-db.ts';
import { ADDED_PAGES, ADDED_POSTS, ISSUE_DATES } from '../../src/seed/legacy-db-data.ts';

const DUMP = `
CREATE TABLE users (id INTEGER, email TEXT);
INSERT INTO users VALUES (1,'someone@example.org');
CREATE TABLE media (r2_key TEXT, legacy_url TEXT, mime TEXT, size INTEGER);
INSERT INTO media VALUES ('2025/12/ab12-photo.jpg','https://files.hadramout.center/media/2025/12/photo.jpg','image/jpeg',10),('2026/11/cd34-new.webp',NULL,'image/webp',20),('a.pdf','https://files.hadramout.center/media/a.pdf','application/pdf',30);
CREATE TABLE entries (public_id INTEGER, collection TEXT, slug TEXT, title TEXT, status TEXT, data TEXT, body TEXT, published_at TEXT, updated_at TEXT, deleted_at TEXT);
INSERT INTO entries VALUES
 (1,'news',NULL,'خبر معروف','published','{}','<p>نص</p>','2026-01-02T10:00:00Z','2026-01-02',NULL),
 (2,'news',NULL,'خبر جديد','published','{"cover":{"media":"2026/11/cd34-new.webp"}}',unistr('<p>\\u0646ص</p><script>x</script>'),'2026-11-03T10:00:00Z','2026-11-03',NULL),
 (3,'news',NULL,'مسودة','draft','{}','','2026-11-03T10:00:00Z','2026-11-04',NULL),
 (4,'articles',NULL,'مقال','published','{"subtitle":"نقد","magazine":{"entry":9},"writer":[{"entry":5}]}','<p>نص</p>','2017-01-01T00:00:00Z','2026-01-01',NULL),
 (5,'people',NULL,'أحمد','published','{}','',NULL,'2026-01-01',NULL);
CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT);
CREATE TABLE IF NOT EXISTS sqlite_sequence(name,seq);
DELETE FROM sqlite_sequence;
INSERT INTO sqlite_sequence VALUES('d1_migrations',2);`;

test('an old-site export is read, compared by id, and never leaks accounts', () => {
  const db = readLegacyDump(DUMP);
  const diff = diffLegacy(db, [{ id: 1, title: 'خبر معروف', body: '<p>نص</p>' }, { id: 77, title: 'x', body: '' }] as never);
  assert.deepEqual(diff.added.map((p) => p.id), [2, 4]); // published only
  assert.deepEqual([diff.removed, diff.retitled, diff.rewritten], [[77], [], []]);
  const [news, article] = diff.added;
  assert.equal(news?.body, '<p>نص</p>');
  assert.equal(news?.cover, 'https://media.hadramout.center/2026/11/cd34-new.webp');
  assert.deepEqual([article?.authors, article?.terms[0]?.name, article?.data.magazine_id, article?.datePrecision], [['أحمد'], 'نقد', 9, 'month']);
  assert.deepEqual([db.pdfs, db.files.count], [{ count: 1, bytes: 30 }, 3]);
  assert.ok(!JSON.stringify([...db.entries.values()]).includes('someone@example.org'));
});

test('bodies: files keep the address we serve, links to the old site become our own, meeting credentials go', () => {
  const media = new Map([['2025/12/ab12-photo.jpg', 'https://files.hadramout.center/media/2025/12/photo.jpg']]);
  const out = legacyBody('<p><img src="https://media.hadramout.center/2025/12/ab12-photo.jpg"><a href="https://hadramout.center/news/9690">x</a></p><p>Passcode: 1234</p>', media);
  assert.match(out, /files\.hadramout\.center\/media\/2025\/12\/photo\.jpg/);
  assert.match(out, /href="\/news\/9690"/);
  assert.doesNotMatch(out, /1234/);
  assert.doesNotMatch(legacyBody('<figure><a href="/x.jpg"><img src="https://files.hadramout.center/media/x.jpg"></a></figure><h3><mark>عنوان</mark></h3>', media), /<a |<mark/);
});

test('the committed data holds public content only', () => {
  const file = readFileSync('src/seed/legacy-db-data.ts', 'utf8');
  assert.doesNotMatch(file, /[\w.]+@gmail\.com|zoom\.us|<script/i);
  assert.deepEqual([ADDED_POSTS.length, ADDED_PAGES.length, Object.keys(ISSUE_DATES).length], [34, 5, 40]);
  for (const d of Object.values(ISSUE_DATES)) assert.match(d, /^\d{4}-\d{2}-\d{2}$/);
  // as the crawl stored news: the opening «المكلا / إعلام المركز» is the dateline field, not the body's first line
  const news = ADDED_POSTS.find((p) => p.id === 10365);
  assert.equal(news?.fields.dateline, 'المكلا / إعلام المركز');
  assert.doesNotMatch(news?.body ?? '', /إعلام المركز/);
  assert.doesNotMatch(news?.excerpt ?? '', /^المكلا/);
});
