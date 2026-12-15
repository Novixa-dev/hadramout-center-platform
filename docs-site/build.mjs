#!/usr/bin/env node
/**
 * Standalone builder for docs.hadramout.center (the Hadhramout Center Platform Book).
 * Zero dependency on Payload CMS or Next.js. Generates:
 *   - Bilingual Arabic (RTL) & English (LTR) static HTML chapters + home + full book
 *   - Full-text search index (search.json per language)
 *   - Canonical URLs, Open Graph, hreflang, Twitter cards
 *   - sitemap.xml, robots.txt, and bilingual 404.html
 *   - Optional PDFs (--pdf with CHROME_PATH)
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const out = resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : join(here, '..', 'dist'));
const wantPdf = args.includes('--pdf');

const DOCS_ORIGIN = 'https://docs.hadramout.center';
const SITE = 'https://hadramout.center';
const today = new Date().toISOString().slice(0, 10);

const LANGS = {
  ar: {
    dir: 'rtl', name: 'العربية', other: 'en', book: 'كتاب منصة مركز حضرموت', short: 'كتاب المنصة',
    tagline: 'المرجع الشامل لمنصة مركز حضرموت للدراسات التاريخية والتوثيق والنشر: الأقسام والميزات والتشغيل والقواعد.',
    search: 'ابحث في الكتاب', noResults: 'لا نتائج', chapters: 'الفصول', chapter: 'الفصل', onPage: 'في هذا الفصل', prev: 'السابق', next: 'التالي',
    full: 'الكتاب كاملاً', pdf: 'تنزيل PDF', theme: 'تبديل الوضع', menu: 'القائمة', skip: 'تخطي إلى المحتوى', home: 'الرئيسية',
    site: 'زيارة المنصة', updated: 'آخر تحديث', by: 'إعداد نوڤيكسا لمركز حضرموت', start: 'ابدأ القراءة', results: 'نتيجة',
  },
  en: {
    dir: 'ltr', name: 'English', other: 'ar', book: 'The Hadhramout Center Platform Book', short: 'Platform book',
    tagline: 'The complete reference to the platform of the Hadhramout Center for Historical Studies, Documentation and Publishing: sections, features, operations and rules.',
    search: 'Search the book', noResults: 'No results', chapters: 'Chapters', chapter: 'Chapter', onPage: 'In this chapter', prev: 'Previous', next: 'Next',
    full: 'Full book', pdf: 'Download PDF', theme: 'Toggle theme', menu: 'Menu', skip: 'Skip to content', home: 'Home',
    site: 'Visit the platform', updated: 'Last updated', by: 'Prepared by Novixa for the Hadhramout Center', start: 'Start reading', results: 'results',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';

function render(md) {
  const headings = [];
  const used = new Set();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        if (depth === 1) return '';
        let id = slugify(strip(text));
        while (used.has(id)) id += '-2';
        used.add(id);
        if (depth === 2) headings.push({ id, text: strip(text) });
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${text}</h${depth}>\n`;
      },
      table(token) {
        const head = token.header.map((c) => `<th scope="col">${this.parser.parseInline(c.tokens)}</th>`).join('');
        const rows = token.rows.map((r) => `<tr>${r.map((c) => `<td>${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`).join('');
        return `<div class="table"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });
  const title = (md.match(/^#\s+(.+)$/m) || ['', ''])[1].trim();
  return { title, html: marked.parse(md), headings };
}

function load(lang) {
  const dir = join(here, 'content', lang);
  return readdirSync(dir)
    .filter((f) => /^\d\d-.+\.md$/.test(f))
    .sort()
    .map((file, i) => {
      const md = readFileSync(join(dir, file), 'utf8');
      const { title, html, headings } = render(md);
      const lead = (md.match(/^>\s*(.+)$/m) || ['', ''])[1];
      return { n: i + 1, slug: file.replace(/^\d\d-|\.md$/g, ''), title, html, headings, lead: strip(new Marked().parseInline(lead || '')) };
    });
}

const icon = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
};

function shell({ lang, t, title, description, body, chapters, current, file, otherFile }) {
  const canonical = `${DOCS_ORIGIN}/${lang}/${file === 'index.html' ? '' : file}`;
  const otherCanonical = `${DOCS_ORIGIN}/${t.other}/${otherFile === 'index.html' ? '' : otherFile}`;
  const nav = chapters
    .map((c) => `<li><a href="${c.slug}.html"${current === c.slug ? ' aria-current="page"' : ''}><span class="n">${String(c.n).padStart(2, '0')}</span>${esc(c.title)}</a></li>`)
    .join('');
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(t.book)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#174438">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="${lang}" href="${esc(canonical)}">
<link rel="alternate" hreflang="${t.other}" href="${esc(otherCanonical)}">
<link rel="alternate" hreflang="x-default" href="${DOCS_ORIGIN}/ar/${file === 'index.html' ? '' : file}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="book">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:site_name" content="${esc(t.book)}">
<meta property="og:locale" content="${lang === 'ar' ? 'ar_YE' : 'en_US'}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<link rel="icon" href="../assets/logo-icon.svg" type="image/svg+xml">
<link rel="preload" href="../assets/fonts/plexui-ar-400-v2.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/book.css">
<script src="../assets/theme.js"></script>
</head>
<body>
<a class="skip" href="#content">${t.skip}</a>
<header class="top">
  <button class="icon-btn menu-btn" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t.menu}">${icon.menu}</button>
  <a class="brand" href="index.html"><img src="../assets/logo-icon.svg" alt="" width="34" height="34"><span><strong>${esc(t.short)}</strong><small>${lang === 'ar' ? 'مركز حضرموت' : 'Hadhramout Center'}</small></span></a>
  <button class="search-btn" type="button" data-search-open aria-haspopup="dialog">${icon.search}<span>${t.search}</span><kbd>/</kbd></button>
  <nav class="top-links" aria-label="${lang === 'ar' ? 'روابط' : 'Links'}">
    <a href="../${t.other}/${otherFile}" hreflang="${t.other}" lang="${t.other}">${LANGS[t.other].name}</a>
    <button class="icon-btn" type="button" data-theme-toggle aria-label="${t.theme}">${icon.moon}</button>
  </nav>
</header>
<div class="layout">
  <aside id="sidebar" class="sidebar">
    <nav aria-label="${t.chapters}">
      <p class="side-title">${t.chapters}</p>
      <ol class="chapters">${nav}</ol>
      <p class="side-title">${lang === 'ar' ? 'روابط' : 'More'}</p>
      <ul class="side-links">
        <li><a href="book.html"${file === 'book.html' ? ' aria-current="page"' : ''}>${icon.book}${t.full}</a></li>
        <li><a href="hadramout-platform-book-${lang}.pdf" download>${icon.download}${t.pdf}</a></li>
        <li><a href="${SITE}/${lang}" rel="noopener">${t.site} ↗</a></li>
      </ul>
    </nav>
  </aside>
  <main id="content" tabindex="-1">${body}</main>
</div>
<div class="search" role="dialog" aria-modal="true" aria-label="${t.search}" hidden>
  <div class="search-box">
    <label class="search-field">${icon.search}<input type="search" placeholder="${t.search}" autocomplete="off" spellcheck="false" aria-describedby="search-count"></label>
    <p id="search-count" class="search-count" aria-live="polite"></p>
    <ol class="search-results"></ol>
  </div>
</div>
<script src="../assets/book.js" data-lang="${lang}" data-empty="${esc(t.noResults)}" data-results="${esc(t.results)}" defer></script>
</body>
</html>
`;
}

function chapterBody(c, i, chapters, t) {
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  const toc = c.headings.length
    ? `<nav class="toc" aria-label="${t.onPage}"><p>${t.onPage}</p><ol>${c.headings.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ol></nav>`
    : '';
  return `<article class="doc">
  <p class="eyebrow">${t.chapter} ${String(c.n).padStart(2, '0')}</p>
  <h1>${esc(c.title)}</h1>
  ${toc}
  <div class="prose">${c.html}</div>
  <nav class="pager" aria-label="${t.prev} / ${t.next}">
    ${prev ? `<a class="prev" href="${prev.slug}.html"><small>${t.prev}</small>${esc(prev.title)}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="${next.slug}.html"><small>${t.next}</small>${esc(next.title)}</a>` : '<span></span>'}
  </nav>
  <p class="meta">${t.updated}: <time datetime="${today}">${today}</time> · ${t.by}</p>
</article>`;
}

function homeBody(chapters, t) {
  return `<section class="hero">
  <p class="eyebrow">${t.by}</p>
  <h1>${esc(t.book)}</h1>
  <p class="lead">${esc(t.tagline)}</p>
  <p class="hero-actions"><a class="btn" href="${chapters[0].slug}.html">${t.start}</a><a class="btn btn--ghost" href="book.html">${t.full}</a><a class="btn btn--ghost" href="hadramout-platform-book-${t === LANGS.ar ? 'ar' : 'en'}.pdf" download>${t.pdf}</a></p>
</section>
<ol class="cards">${chapters
    .map((c) => `<li><a href="${c.slug}.html"><span class="n">${String(c.n).padStart(2, '0')}</span><strong>${esc(c.title)}</strong><span>${esc(c.lead.slice(0, 150))}${c.lead.length > 150 ? '…' : ''}</span></a></li>`)
    .join('')}</ol>
<p class="meta">${t.updated}: <time datetime="${today}">${today}</time></p>`;
}

function bookBody(chapters, t) {
  return `<article class="doc doc--book">
  <section class="cover"><img src="../assets/logo-icon.svg" alt="" width="96" height="96"><h1>${esc(t.book)}</h1><p class="lead">${esc(t.tagline)}</p><p class="meta">${t.by} · ${today}</p></section>
  <nav class="toc toc--book" aria-label="${t.chapters}"><p>${t.chapters}</p><ol>${chapters.map((c) => `<li><a href="#ch-${c.slug}">${esc(c.title)}</a></li>`).join('')}</ol></nav>
  ${chapters.map((c) => `<section class="chapter" id="ch-${c.slug}"><p class="eyebrow">${t.chapter} ${String(c.n).padStart(2, '0')}</p><h1>${esc(c.title)}</h1><div class="prose">${c.html.replace(/ id="/g, ` id="${c.slug}-`).replace(/href="#/g, `href="#${c.slug}-`)}</div></section>`).join('\n')}
</article>`;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true });

const sitemapUrls = [];

for (const [lang, t] of Object.entries(LANGS)) {
  const chapters = load(lang);
  mkdirSync(join(out, lang), { recursive: true });
  const index = [];
  sitemapUrls.push(`${DOCS_ORIGIN}/${lang}/`, `${DOCS_ORIGIN}/${lang}/book.html`);
  chapters.forEach((c, i) => {
    writeFileSync(join(out, lang, `${c.slug}.html`), shell({ lang, t, title: c.title, description: c.lead || t.tagline, body: chapterBody(c, i, chapters, t), chapters, current: c.slug, file: `${c.slug}.html`, otherFile: `${c.slug}.html` }));
    sitemapUrls.push(`${DOCS_ORIGIN}/${lang}/${c.slug}.html`);
    const parts = c.html.split(/(?=<h2 id=")/);
    for (const part of parts) {
      const m = part.match(/^<h2 id="([^"]+)">(.*?)<\/h2>/s);
      index.push({ t: c.title, s: m ? strip(m[2]).replace(/^#/, '') : '', u: `${c.slug}.html${m ? `#${m[1]}` : ''}`, x: strip(part).replace(/^#/, '').slice(0, 1200) });
    }
  });
  writeFileSync(join(out, lang, 'index.html'), shell({ lang, t, title: t.book, description: t.tagline, body: homeBody(chapters, t), chapters, current: '', file: 'index.html', otherFile: 'index.html' }));
  writeFileSync(join(out, lang, 'book.html'), shell({ lang, t, title: t.full, description: t.tagline, body: bookBody(chapters, t), chapters, current: '', file: 'book.html', otherFile: 'book.html' }));
  writeFileSync(join(out, lang, 'search.json'), JSON.stringify(index));
}

writeFileSync(
  join(out, 'index.html'),
  `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${LANGS.ar.book} · ${LANGS.en.book}</title><meta name="robots" content="noindex"><link rel="stylesheet" href="assets/book.css"><script src="assets/pick-lang.js"></script></head><body class="pick"><main><img src="assets/logo-icon.svg" alt="" width="72" height="72"><h1>${LANGS.ar.book}</h1><p><a class="btn" href="ar/index.html">العربية</a> <a class="btn btn--ghost" href="en/index.html" lang="en">English</a></p></main></body></html>\n`,
);

writeFileSync(
  join(out, '404.html'),
  `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404 · ${LANGS.ar.book}</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/assets/book.css"></head><body class="pick"><main><img src="/assets/logo-icon.svg" alt="" width="72" height="72"><h1>الصفحة غير موجودة · Page Not Found</h1><p>الصفحة التي تبحث عنها غير متوفرة في التوثيق.</p><p><a class="btn" href="/ar/index.html">التوثيق بالعربية</a> <a class="btn btn--ghost" href="/en/index.html" lang="en">English Docs</a></p></main></body></html>\n`,
);

writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${DOCS_ORIGIN}/sitemap.xml\n`);

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls
  .map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n')}\n</urlset>\n`;
writeFileSync(join(out, 'sitemap.xml'), sitemapXml);

console.log(`docs built to ${out} (${sitemapUrls.length} URLs)`);

if (wantPdf) {
  const { default: puppeteer } = await import('puppeteer-core');
  const chrome = process.env.CHROME_PATH;
  if (!chrome || !existsSync(chrome)) throw new Error('--pdf needs CHROME_PATH');
  const browser = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox', '--allow-file-access-from-files'] });
  for (const lang of Object.keys(LANGS)) {
    const page = await browser.newPage();
    await page.goto(`file://${join(out, lang, 'book.html')}`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    const file = join(out, lang, `hadramout-platform-book-${lang}.pdf`);
    await page.pdf({
      path: file, format: 'A4', printBackground: true, margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
      displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="font-size:8px;width:100%;text-align:center;color:#777"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
    });
    console.log(`pdf: ${file}`);
    await page.close();
  }
  await browser.close();
}
