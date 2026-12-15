import { BRAND_COLOR, CHAPTER_KEYWORDS, DOCS_ORIGIN, LANGS, SITE_ORIGIN } from './config.mjs';
import { esc } from './render.mjs';

export function canonicalUrl(lang, file) {
  return `${DOCS_ORIGIN}/${lang}/${file === 'index.html' ? '' : file}`;
}

export function pageKeywords(lang, slug) {
  const base = LANGS[lang].keywords;
  const extra = slug && CHAPTER_KEYWORDS[slug] ? CHAPTER_KEYWORDS[slug][lang] ?? [] : [];
  return [...new Set([...extra, ...base])].join(', ');
}

/** Safely serialize JSON-LD so `</script>` can never break out of the script element. */
export function serializeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function buildJsonLd({ lang, t, title, description, file, slug, today, kind }) {
  const url = canonicalUrl(lang, file);
  const ogImage = `${DOCS_ORIGIN}/assets/og-${lang}.png`;
  const publisher = {
    '@type': 'Organization',
    name: t.org,
    url: SITE_ORIGIN,
    logo: {
      '@type': 'ImageObject',
      url: `${DOCS_ORIGIN}/assets/logo-icon.svg`,
    },
  };

  const breadcrumbs = [
    { '@type': 'ListItem', position: 1, name: t.book, item: canonicalUrl(lang, 'index.html') },
  ];
  if (file !== 'index.html') {
    breadcrumbs.push({ '@type': 'ListItem', position: 2, name: title, item: url });
  }

  const mainEntity =
    kind === 'chapter'
      ? {
          '@type': 'TechArticle',
          headline: title,
          description,
          inLanguage: lang,
          url,
          image: ogImage,
          dateModified: today,
          author: { '@type': 'Organization', name: 'Novixa', url: 'https://novixa.dev' },
          publisher,
          isPartOf: {
            '@type': 'Book',
            name: t.book,
            url: canonicalUrl(lang, 'index.html'),
          },
          keywords: pageKeywords(lang, slug),
        }
      : {
          '@type': 'Book',
          name: t.book,
          description,
          inLanguage: lang,
          url,
          image: ogImage,
          dateModified: today,
          publisher,
          bookFormat: 'https://schema.org/EBook',
        };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      mainEntity,
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs,
      },
    ],
  };
}

/**
 * Generates a standards-compliant multilingual sitemap.xml with xhtml:link hreflang alternates.
 */
export function buildSitemapXml(chaptersByLang, today) {
  const files = [
    'index.html',
    'book.html',
    ...chaptersByLang.ar.map((c) => `${c.slug}.html`),
  ];

  const entries = [];
  for (const lang of Object.keys(LANGS)) {
    for (const file of files) {
      const loc = canonicalUrl(lang, file);
      const arHref = canonicalUrl('ar', file);
      const enHref = canonicalUrl('en', file);
      entries.push(
        `  <url>\n` +
          `    <loc>${esc(loc)}</loc>\n` +
          `    <lastmod>${today}</lastmod>\n` +
          `    <xhtml:link rel="alternate" hreflang="ar" href="${esc(arHref)}"/>\n` +
          `    <xhtml:link rel="alternate" hreflang="en" href="${esc(enHref)}"/>\n` +
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(arHref)}"/>\n` +
          `  </url>`,
      );
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
    `        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `${entries.join('\n')}\n` +
    `</urlset>\n`
  );
}

export function buildRobotsTxt() {
  return `User-agent: *\nAllow: /\nDisallow: /404.html\n\nSitemap: ${DOCS_ORIGIN}/sitemap.xml\n`;
}

export function buildManifestJson() {
  return JSON.stringify(
    {
      name: LANGS.ar.book,
      short_name: LANGS.ar.short,
      description: LANGS.ar.tagline,
      start_url: '/ar/',
      display: 'standalone',
      background_color: '#f8f6f0',
      theme_color: BRAND_COLOR,
      lang: 'ar',
      dir: 'rtl',
      icons: [
        { src: '/assets/logo-icon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
    },
    null,
    2,
  );
}

/**
 * Generates llms.txt — a concise machine-readable index for AI assistants & search agents.
 */
export function buildLlmsTxt(chaptersByLang) {
  const arList = chaptersByLang.ar
    .map((c) => `- [${c.title}](${canonicalUrl('ar', `${c.slug}.html`)}): ${c.lead}`)
    .join('\n');
  const enList = chaptersByLang.en
    .map((c) => `- [${c.title}](${canonicalUrl('en', `${c.slug}.html`)}): ${c.lead}`)
    .join('\n');
  return [
    `# ${LANGS.en.book}`,
    '',
    `> ${LANGS.en.tagline}`,
    '',
    `- Main Platform: ${SITE_ORIGIN}`,
    `- Documentation (Arabic): ${DOCS_ORIGIN}/ar/`,
    `- Documentation (English): ${DOCS_ORIGIN}/en/`,
    `- Full Book PDF (Arabic): ${DOCS_ORIGIN}/ar/hadramout-platform-book-ar.pdf`,
    `- Full Book PDF (English): ${DOCS_ORIGIN}/en/hadramout-platform-book-en.pdf`,
    '',
    '## Chapters (English)',
    enList,
    '',
    '## الفصول (العربية)',
    arList,
    '',
  ].join('\n');
}
