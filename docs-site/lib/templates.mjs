import { BRAND_COLOR, DOCS_ORIGIN, LANGS, SITE_ORIGIN } from './config.mjs';
import { esc } from './render.mjs';
import { buildJsonLd, canonicalUrl, pageKeywords, serializeJsonLd } from './seo.mjs';

const ICONS = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
};

export function renderShell({ lang, t, title, description, body, chapters, current, file, otherFile, today, kind }) {
  const canonical = canonicalUrl(lang, file);
  const otherCanonical = canonicalUrl(t.other, otherFile);
  const ogImage = `${DOCS_ORIGIN}/assets/og-${lang}.png`;
  const keywords = pageKeywords(lang, current);
  const jsonLd = serializeJsonLd(buildJsonLd({ lang, t, title, description, file, slug: current, today, kind }));
  const fullTitle = file === 'index.html' ? `${t.book} · ${t.shortOrg}` : `${title} · ${t.book}`;

  const nav = chapters
    .map(
      (c) =>
        `<li><a href="${c.slug}.html"${current === c.slug ? ' aria-current="page"' : ''}><span class="n">${String(c.n).padStart(2, '0')}</span>${esc(c.title)}</a></li>`,
    )
    .join('');

  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="keywords" content="${esc(keywords)}">
<meta name="author" content="${esc(t.org)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="theme-color" content="${BRAND_COLOR}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="${lang}" href="${esc(canonical)}">
<link rel="alternate" hreflang="${t.other}" href="${esc(otherCanonical)}">
<link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl('ar', file))}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${kind === 'chapter' ? 'article' : 'book'}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:site_name" content="${esc(t.book)}">
<meta property="og:locale" content="${t.locale}">
<meta property="og:locale:alternate" content="${LANGS[t.other].locale}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(fullTitle)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<meta name="twitter:image:alt" content="${esc(fullTitle)}">
<link rel="manifest" href="../site.webmanifest">
<link rel="icon" href="../assets/logo-icon.svg" type="image/svg+xml">
<link rel="preload" href="../assets/fonts/plexui-ar-400-v2.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/book.css">
<script type="application/ld+json">${jsonLd}</script>
<script src="../assets/theme.js"></script>
</head>
<body>
<a class="skip" href="#content">${t.skip}</a>
<header class="top">
  <button class="icon-btn menu-btn" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t.menu}">${ICONS.menu}</button>
  <a class="brand" href="index.html"><img src="../assets/logo-icon.svg" alt="" width="34" height="34"><span><strong>${esc(t.short)}</strong><small>${esc(t.shortOrg)}</small></span></a>
  <button class="search-btn" type="button" data-search-open aria-haspopup="dialog">${ICONS.search}<span>${t.search}</span><kbd>/</kbd></button>
  <nav class="top-links" aria-label="${lang === 'ar' ? 'روابط' : 'Links'}">
    <a href="../${t.other}/${otherFile}" hreflang="${t.other}" lang="${t.other}">${LANGS[t.other].name}</a>
    <button class="icon-btn" type="button" data-theme-toggle aria-label="${t.theme}">${ICONS.moon}</button>
  </nav>
</header>
<div class="layout">
  <aside id="sidebar" class="sidebar">
    <nav aria-label="${t.chapters}">
      <p class="side-title">${t.chapters}</p>
      <ol class="chapters">${nav}</ol>
      <p class="side-title">${lang === 'ar' ? 'روابط' : 'More'}</p>
      <ul class="side-links">
        <li><a href="book.html"${file === 'book.html' ? ' aria-current="page"' : ''}>${ICONS.book}${t.full}</a></li>
        <li><a href="hadramout-platform-book-${lang}.pdf" download>${ICONS.download}${t.pdf}</a></li>
        <li><a href="${SITE_ORIGIN}/${lang}" rel="noopener">${t.site} ↗</a></li>
      </ul>
    </nav>
  </aside>
  <main id="content" tabindex="-1">${body}</main>
</div>
<div class="search" role="dialog" aria-modal="true" aria-label="${t.search}" hidden>
  <div class="search-box">
    <label class="search-field">${ICONS.search}<input type="search" placeholder="${t.search}" autocomplete="off" spellcheck="false" aria-describedby="search-count"></label>
    <p id="search-count" class="search-count" aria-live="polite"></p>
    <ol class="search-results"></ol>
  </div>
</div>
<div class="toast" role="status" aria-live="polite" hidden></div>
<script src="../assets/book.js" data-lang="${lang}" data-empty="${esc(t.noResults)}" data-results="${esc(t.results)}" data-copied="${esc(t.copied)}" defer></script>
</body>
</html>
`;
}

export function renderChapterBody(c, i, chapters, t, today) {
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  const toc = c.headings.length
    ? `<nav class="toc" aria-label="${t.onPage}"><p>${t.onPage}</p><ol>${c.headings.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ol></nav>`
    : '';
  return `<article class="doc">
  <p class="eyebrow">${t.chapter} ${String(c.n).padStart(2, '0')} · <span class="read-time">${esc(t.minRead(c.readingMinutes))}</span></p>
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

export function renderHomeBody(chapters, t, lang, today) {
  return `<section class="hero">
  <p class="eyebrow">${t.by}</p>
  <h1>${esc(t.book)}</h1>
  <p class="lead">${esc(t.tagline)}</p>
  <p class="hero-actions"><a class="btn" href="${chapters[0].slug}.html">${t.start}</a><a class="btn btn--ghost" href="book.html">${t.full}</a><a class="btn btn--ghost" href="hadramout-platform-book-${lang}.pdf" download>${t.pdf}</a></p>
</section>
<ol class="cards">${chapters
    .map(
      (c) =>
        `<li><a href="${c.slug}.html"><span class="n">${String(c.n).padStart(2, '0')}</span><strong>${esc(c.title)}</strong><span>${esc(c.lead.slice(0, 150))}${c.lead.length > 150 ? '…' : ''}</span></a></li>`,
    )
    .join('')}</ol>
<p class="meta">${t.updated}: <time datetime="${today}">${today}</time></p>`;
}

export function renderBookBody(chapters, t, today) {
  return `<article class="doc doc--book">
  <section class="cover"><img src="../assets/logo-icon.svg" alt="" width="96" height="96"><h1>${esc(t.book)}</h1><p class="lead">${esc(t.tagline)}</p><p class="meta">${t.by} · ${today}</p></section>
  <nav class="toc toc--book" aria-label="${t.chapters}"><p>${t.chapters}</p><ol>${chapters.map((c) => `<li><a href="#ch-${c.slug}">${esc(c.title)}</a></li>`).join('')}</ol></nav>
  ${chapters.map((c) => `<section class="chapter" id="ch-${c.slug}"><p class="eyebrow">${t.chapter} ${String(c.n).padStart(2, '0')}</p><h1>${esc(c.title)}</h1><div class="prose">${c.html.replace(/ id="/g, ` id="${c.slug}-`).replace(/href="#/g, `href="#${c.slug}-`)}</div></section>`).join('\n')}
</article>`;
}

export function renderRootPicker() {
  const ogImage = `${DOCS_ORIGIN}/assets/og-ar.png`;
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(LANGS.ar.book)} · ${esc(LANGS.en.book)}</title>
<meta name="description" content="${esc(LANGS.ar.tagline)}">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="${BRAND_COLOR}">
<link rel="canonical" href="${DOCS_ORIGIN}/ar/">
<meta property="og:title" content="${esc(LANGS.ar.book)}">
<meta property="og:description" content="${esc(LANGS.ar.tagline)}">
<meta property="og:type" content="book">
<meta property="og:url" content="${DOCS_ORIGIN}/ar/">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(ogImage)}">
<link rel="icon" href="assets/logo-icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/book.css">
<script src="assets/pick-lang.js"></script>
</head>
<body class="pick"><main><img src="assets/logo-icon.svg" alt="" width="72" height="72"><h1>${esc(LANGS.ar.book)}</h1><p><a class="btn" href="ar/">العربية</a> <a class="btn btn--ghost" href="en/" lang="en">English</a></p></main></body>
</html>
`;
}

export function renderNotFound() {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 · ${esc(LANGS.ar.book)}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="${BRAND_COLOR}">
<link rel="icon" href="/assets/logo-icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/book.css">
</head>
<body class="pick"><main><img src="/assets/logo-icon.svg" alt="" width="72" height="72"><h1>الصفحة غير موجودة · Page Not Found</h1><p>الصفحة التي تبحث عنها غير متوفرة في التوثيق.</p><p><a class="btn" href="/ar/">التوثيق بالعربية</a> <a class="btn btn--ghost" href="/en/" lang="en">English Docs</a></p></main></body>
</html>
`;
}
