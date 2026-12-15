#!/usr/bin/env node
/**
 * Verifies the built docs dist/ output before building the Docker image.
 * Checks required files, PNG signatures, JSON-LD validity, OG tags, keywords, sitemap hreflang, and PDFs.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dist = resolve(process.argv[2] || 'dist');
const requireBinaries = process.argv.includes('--with-binaries');

const errors = [];
const check = (cond, msg) => {
  if (!cond) errors.push(msg);
};

const requiredText = [
  'index.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  'site.webmanifest',
  'llms.txt',
  'ar/index.html',
  'ar/book.html',
  'ar/search.json',
  'en/index.html',
  'en/book.html',
  'en/search.json',
  'assets/book.css',
  'assets/book.js',
  'assets/logo-icon.svg',
];

for (const rel of requiredText) {
  const full = join(dist, rel);
  check(existsSync(full) && statSync(full).size > 0, `missing or empty file: ${rel}`);
}

for (const lang of ['ar', 'en']) {
  const html = readFileSync(join(dist, lang, 'index.html'), 'utf8');
  check(html.includes('<link rel="canonical" href="https://docs.hadramout.center/'), `${lang}/index.html missing canonical`);
  check(html.includes('<meta name="keywords"'), `${lang}/index.html missing meta keywords`);
  check(html.includes(`property="og:image" content="https://docs.hadramout.center/assets/og-${lang}.png"`), `${lang}/index.html missing og:image`);
  check(html.includes('name="twitter:card" content="summary_large_image"'), `${lang}/index.html missing twitter:card`);
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  check(Boolean(ld), `${lang}/index.html missing JSON-LD`);
  if (ld) {
    try {
      const parsed = JSON.parse(ld[1]);
      check(parsed['@context'] === 'https://schema.org', `${lang}/index.html invalid JSON-LD @context`);
    } catch (err) {
      errors.push(`${lang}/index.html JSON-LD parse error: ${err.message}`);
    }
  }
}

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
check(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'), 'sitemap.xml missing xhtml namespace');
check(sitemap.includes('hreflang="x-default"'), 'sitemap.xml missing x-default hreflang');

const manifest = JSON.parse(readFileSync(join(dist, 'site.webmanifest'), 'utf8'));
check(manifest.start_url === '/ar/', 'site.webmanifest invalid start_url');

if (requireBinaries) {
  for (const lang of ['ar', 'en']) {
    const og = join(dist, 'assets', `og-${lang}.png`);
    check(existsSync(og) && statSync(og).size > 10_000, `missing or tiny OG PNG: assets/og-${lang}.png`);
    if (existsSync(og)) {
      const sig = readFileSync(og).subarray(0, 8).toString('hex');
      check(sig === '89504e470d0a1a0a', `invalid PNG signature: assets/og-${lang}.png`);
    }
    const pdf = join(dist, lang, `hadramout-platform-book-${lang}.pdf`);
    check(existsSync(pdf) && statSync(pdf).size > 50_000, `missing or tiny PDF: ${lang}/hadramout-platform-book-${lang}.pdf`);
  }
}

if (errors.length) {
  console.error('✗ docs verification failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ docs dist verified (${requiredText.length} core files, SEO, OG, JSON-LD, sitemap${requireBinaries ? ', PNGs, PDFs' : ''})`);
