#!/usr/bin/env node
/**
 * Standalone builder for docs.hadramout.center (the Hadhramout Center Platform Book).
 *
 * Usage:
 *   node docs-site/build.mjs [--out dist] [--og] [--pdf]
 *
 * Produces:
 *   - Bilingual Arabic (RTL) & English (LTR) chapter pages, home pages, full-book pages
 *   - Full-text search indexes (ar/search.json, en/search.json)
 *   - Branded 1200x630 PNG Open Graph social cards (assets/og-ar.png, assets/og-en.png)
 *   - Downloadable A4 PDFs (ar/hadramout-platform-book-ar.pdf, en/hadramout-platform-book-en.pdf)
 *   - Multilingual sitemap.xml (with xhtml:link hreflang), robots.txt, site.webmanifest, llms.txt, 404.html
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS } from './lib/config.mjs';
import { loadChapters, stripHtml } from './lib/render.mjs';
import { buildLlmsTxt, buildManifestJson, buildRobotsTxt, buildSitemapXml } from './lib/seo.mjs';
import {
  renderBookBody,
  renderChapterBody,
  renderHomeBody,
  renderNotFound,
  renderRootPicker,
  renderShell,
} from './lib/templates.mjs';
import { generateOgAndPdfs } from './lib/og-and-pdf.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const out = resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : join(here, '..', 'dist'));
const wantPdf = args.includes('--pdf');
const wantOg = args.includes('--og') || wantPdf;
const today = new Date().toISOString().slice(0, 10);

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true });
if (existsSync(join(here, 'static'))) cpSync(join(here, 'static'), out, { recursive: true });

const chaptersByLang = {};

for (const [lang, t] of Object.entries(LANGS)) {
  const chapters = loadChapters(join(here, 'content'), lang);
  chaptersByLang[lang] = chapters;
  mkdirSync(join(out, lang), { recursive: true });

  const searchIndex = [];
  chapters.forEach((c, i) => {
    writeFileSync(
      join(out, lang, `${c.slug}.html`),
      renderShell({
        lang,
        t,
        title: c.title,
        description: c.lead || t.tagline,
        body: renderChapterBody(c, i, chapters, t, today),
        chapters,
        current: c.slug,
        file: `${c.slug}.html`,
        otherFile: `${c.slug}.html`,
        today,
        kind: 'chapter',
      }),
    );

    const parts = c.html.split(/(?=<h2 id=")/);
    for (const part of parts) {
      const m = part.match(/^<h2 id="([^"]+)">(.*?)<\/h2>/s);
      searchIndex.push({
        t: c.title,
        s: m ? stripHtml(m[2]).replace(/^#/, '') : '',
        u: `${c.slug}.html${m ? `#${m[1]}` : ''}`,
        x: stripHtml(part).replace(/^#/, '').slice(0, 1200),
      });
    }
  });

  writeFileSync(
    join(out, lang, 'index.html'),
    renderShell({
      lang,
      t,
      title: t.book,
      description: t.tagline,
      body: renderHomeBody(chapters, t, lang, today),
      chapters,
      current: '',
      file: 'index.html',
      otherFile: 'index.html',
      today,
      kind: 'book',
    }),
  );

  writeFileSync(
    join(out, lang, 'book.html'),
    renderShell({
      lang,
      t,
      title: t.full,
      description: t.tagline,
      body: renderBookBody(chapters, t, today),
      chapters,
      current: '',
      file: 'book.html',
      otherFile: 'book.html',
      today,
      kind: 'book',
    }),
  );

  writeFileSync(join(out, lang, 'search.json'), JSON.stringify(searchIndex));
}

writeFileSync(join(out, 'index.html'), renderRootPicker());
writeFileSync(join(out, '404.html'), renderNotFound());
writeFileSync(join(out, 'robots.txt'), buildRobotsTxt());
writeFileSync(join(out, 'sitemap.xml'), buildSitemapXml(chaptersByLang, today));
writeFileSync(join(out, 'site.webmanifest'), buildManifestJson());
writeFileSync(join(out, 'llms.txt'), buildLlmsTxt(chaptersByLang));

await generateOgAndPdfs({
  outDir: out,
  assetsDir: join(here, 'assets'),
  wantOg,
  wantPdf,
});

console.log(`docs built to ${out} (ar=${chaptersByLang.ar.length}, en=${chaptersByLang.en.length} chapters)`);
