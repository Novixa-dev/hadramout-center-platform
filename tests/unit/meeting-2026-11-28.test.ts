/** What the Center asked for in the meeting of 2026-11-28 (docs/client/08-meeting-2026-11-28-traceability-ar.md). */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { syncPdfFile, videoLinkField } from '../../src/collections/media-fields.ts';
import { isMpegAudio, normalizeAudioUpload } from '../../src/lib/audio-upload.ts';
import { isUpcoming } from '../../src/lib/calendar.ts';
import { parseRange } from '../../src/lib/serve-file.ts';
import { localizeLegacyMedia, resolveLegacyPath } from '../../src/lib/legacy-media.ts';
import { parseListQuery } from '../../src/lib/list-query.ts';
import { registerHooks } from 'node:module';

// see admin-i18n.test.ts: plain Node needs the file name of `next/cache`
registerHooks({ resolve: (spec, ctx, next) => next(spec === 'next/cache' ? 'next/cache.js' : spec, ctx) });
const { Books, ForumEvents, Magazines, News, Videos } = await import('../../src/collections/content.ts');

const names = (fields: readonly unknown[]): string[] =>
  fields.flatMap((f) => {
    const x = f as { name?: string; fields?: unknown[] };
    return [...(x.name ? [x.name] : []), ...(!x.name && x.fields ? names(x.fields) : [])];
  });

describe('a video is a pasted YouTube link', () => {
  const field = videoLinkField() as unknown as { hooks: { beforeValidate: ((a: { value: unknown }) => unknown)[] }; validate: (v: unknown, o: object) => true | string };
  const store = (value: unknown) => field.hooks.beforeValidate[0]?.({ value });
  test('every form of the address is stored as the id', () => {
    for (const link of ['8mLzjsj-kw0', 'https://www.youtube.com/watch?v=8mLzjsj-kw0&list=PLhQsFQETXPWSle5&index=13', 'https://youtu.be/8mLzjsj-kw0?si=abc', 'https://m.youtube.com/shorts/8mLzjsj-kw0', ' https://www.youtube.com/live/8mLzjsj-kw0 ']) {
      assert.equal(store(link), '8mLzjsj-kw0', link);
    }
  });
  test('anything else is refused, in the editor’s language; empty is allowed', () => {
    assert.match(String(field.validate('https://www.facebook.com/reel/1', {})), /يوتيوب/);
    assert.match(String(field.validate('https://www.youtube.com/playlist?list=PLx', { req: { i18n: { language: 'en' } } })), /YouTube/);
    for (const v of ['', null, undefined, '8mLzjsj-kw0']) assert.equal(field.validate(v, {}), true);
  });
  test('videos and forum events use it', () => {
    for (const c of [Videos, ForumEvents]) assert.ok(names(c.fields).includes('youtubeId'));
  });
});

describe('the PDF of a book or an issue is uploaded', () => {
  test('both collections have the upload and keep the link', () => {
    for (const c of [Books, Magazines]) for (const f of ['pdfFile', 'pdf']) assert.ok(names(c.fields).includes(f), `${c.slug}.${f}`);
  });
  const run = (data: object, originalDoc: object = {}) =>
    syncPdfFile({ data, originalDoc, req: { payload: { findByID: async ({ id }: { id: number }) => ({ url: `/api/media/file/${id}.pdf` }) } } } as never) as Promise<{ pdf?: string | null }>;
  test('an upload fills the link, taking it away clears only what it filled', async () => {
    assert.equal((await run({ pdfFile: 7 })).pdf, '/api/media/file/7.pdf');
    assert.equal((await run({ pdfFile: null, pdf: '/api/media/file/7.pdf' }, { pdfFile: 7 })).pdf, null);
    assert.equal((await run({ pdfFile: null, pdf: 'https://example.org/a.pdf' }, { pdfFile: 7 })).pdf, 'https://example.org/a.pdf');
    assert.equal((await run({ pdf: 'https://example.org/a.pdf' })).pdf, 'https://example.org/a.pdf');
  });
});

describe('sound saved as .mpeg', () => {
  const mp3 = Buffer.from([0xff, 0xfb, 0x90, 0x64, 0, 0]);
  const film = Buffer.from([0x00, 0x00, 0x01, 0xba, 0x44]);
  test('MP3 sound is recognised by its bytes', () => {
    assert.ok(isMpegAudio(mp3));
    assert.ok(isMpegAudio(Buffer.from('ID3\x03')));
    assert.ok(!isMpegAudio(film));
    assert.ok(!isMpegAudio(Buffer.alloc(0)));
  });
  test('it is renamed; a film and other files are left alone', () => {
    const f = normalizeAudioUpload({ name: 'حلقة.mpeg', mimetype: 'video/mpeg', data: mp3 });
    assert.deepEqual([f.name, f.mimetype], ['حلقة.mp3', 'audio/mpeg']);
    assert.equal(normalizeAudioUpload({ name: 'film.mpeg', mimetype: 'video/mpeg', data: film }).mimetype, 'video/mpeg');
    assert.equal(normalizeAudioUpload({ name: 'a.pdf', mimetype: 'application/pdf', data: mp3 }).name, 'a.pdf');
  });
});

test('news can be grouped by category and name people', () => {
  for (const f of ['category', 'mentions']) assert.ok(names(News.fields).includes(f));
  assert.equal(parseListQuery({ category: '5' }, 'news').category, 5);
});

test('only what is still to come can be added to a calendar (Mukalla time)', () => {
  const now = new Date('2026-11-28T22:30:00Z'); // 29 November, 01:30 in Mukalla
  assert.ok(!isUpcoming('2026-11-28', now));
  assert.ok(isUpcoming('2026-11-29T00:00:00.000Z', now));
});

test('byte ranges', () => {
  assert.deepEqual(parseRange('bytes=0-99', 1000), { start: 0, end: 99 });
  assert.deepEqual(parseRange('bytes=900-', 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange('bytes=-100', 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange('bytes=0-99999', 1000), { start: 0, end: 999 });
  assert.equal(parseRange('bytes=1000-', 1000), 'invalid');
  assert.equal(parseRange(null, 1000), null);
  assert.equal(parseRange('bytes=-', 1000), null);
});

test('files are found at the old site’s new address, and book PDFs with direction marks in their names open', () => {
  assert.equal(localizeLegacyMedia('https://media.hadramout.center/2026/11/cd63b1b1-01-2.webp'), '/legacy-media/2026/11/cd63b1b1-01-2.webp');
  assert.ok(resolveLegacyPath(['2023', '10', '‎⁨في-حضرة-رائد-الطليعة⁩.pdf']));
  assert.equal(resolveLegacyPath(['2023', '‮..', 'x.pdf']), null);
});

test('staff uploads skip the proxy (it would cut them at 10 MB); nothing else does', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('src/proxy.ts', 'utf8').match(/matcher: \['\/(.+?)', \{ source: '\/api\/media\/:path\*', missing: \[\{ type: 'cookie', key: 'payload-token' \}\] \}\]/)?.[1];
  assert.ok(src);
  const all = new RegExp(`^/${src}$`);
  for (const p of ['/api/media', '/api/media/5', '/api/media/file/a.pdf', '/_next/static/x.js']) assert.ok(!all.test(p), p);
  for (const p of ['/', '/ar', '/api/news', '/api/mediation', '/api/hc/contact', '/admin']) assert.ok(all.test(p), p);
});
