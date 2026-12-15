import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACCENT_COLOR, BRAND_COLOR, LANGS } from './config.mjs';
import { esc } from './render.mjs';

function buildOgHtml(lang, t, assetsDir) {
  const logoSvg = readFileSync(join(assetsDir, 'logo-icon.svg'), 'utf8');
  const fontNaskh = readFileSync(join(assetsDir, 'fonts', 'naskh-ar-700-v2.woff2')).toString('base64');
  const fontUi = readFileSync(join(assetsDir, 'fonts', 'plexui-ar-600-v2.woff2')).toString('base64');
  const badge = lang === 'ar' ? 'المرجع الرسمي للمنصة · docs.hadramout.center' : 'Official Platform Reference · docs.hadramout.center';
  const chips =
    lang === 'ar'
      ? ['10 فصول شاملة', 'بحث فوري', 'عربي / English', 'نسخة PDF']
      : ['10 Chapters', 'Instant Search', 'Arabic & English', 'Downloadable PDF'];

  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<style>
@font-face { font-family: 'Naskh'; src: url(data:font/woff2;base64,${fontNaskh}) format('woff2'); font-weight: 700; }
@font-face { font-family: 'PlexUI'; src: url(data:font/woff2;base64,${fontUi}) format('woff2'); font-weight: 600; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body {
  font-family: 'PlexUI', system-ui, sans-serif;
  background: radial-gradient(circle at 15% 15%, #205c4c 0%, ${BRAND_COLOR} 52%, #0d2921 100%);
  color: #f7f4ec;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 56px 68px;
  position: relative;
}
.frame {
  position: absolute; inset: 22px;
  border: 1.5px solid rgba(200, 164, 93, 0.38);
  border-radius: 18px;
  pointer-events: none;
}
.top {
  display: flex; align-items: center; justify-content: space-between; gap: 24px;
}
.brand { display: flex; align-items: center; gap: 18px; }
.logo { width: 72px; height: 72px; background: rgba(255,255,255,0.08); border: 1px solid rgba(200,164,93,0.45); border-radius: 16px; padding: 10px; display: flex; align-items: center; justify-content: center; }
.logo svg { width: 100%; height: 100%; }
.org { font-size: 21px; color: #e9dec4; opacity: 0.95; }
.badge {
  font-size: 17px; color: ${ACCENT_COLOR};
  border: 1px solid rgba(200, 164, 93, 0.48);
  background: rgba(200, 164, 93, 0.10);
  padding: 8px 18px; border-radius: 999px;
}
.center { margin: 16px 0; }
h1 {
  font-family: 'Naskh', 'PlexUI', serif;
  font-size: ${lang === 'ar' ? '64px' : '54px'};
  line-height: 1.22;
  color: #ffffff;
  margin-bottom: 18px;
}
.lead {
  font-size: 23px;
  line-height: 1.55;
  color: rgba(247, 244, 236, 0.86);
  max-width: 980px;
}
.bottom {
  display: flex; align-items: center; justify-content: space-between; gap: 20px;
  border-top: 1px solid rgba(200, 164, 93, 0.25);
  padding-top: 22px;
}
.chips { display: flex; gap: 12px; flex-wrap: wrap; }
.chip {
  font-size: 16px; color: #f7f4ec;
  background: rgba(255,255,255,0.10);
  border: 1px solid rgba(255,255,255,0.16);
  padding: 7px 16px; border-radius: 10px;
}
.novixa { font-size: 17px; color: ${ACCENT_COLOR}; letter-spacing: 0.02em; }
</style>
</head>
<body>
  <div class="frame"></div>
  <div class="top">
    <div class="brand">
      <div class="logo">${logoSvg}</div>
      <div class="org">${esc(t.org)}</div>
    </div>
    <div class="badge">${esc(badge)}</div>
  </div>
  <div class="center">
    <h1>${esc(t.book)}</h1>
    <p class="lead">${esc(t.tagline)}</p>
  </div>
  <div class="bottom">
    <div class="chips">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
    <div class="novixa">Novixa · Engineered for Growth</div>
  </div>
</body>
</html>`;
}

export async function generateOgAndPdfs({ outDir, assetsDir, wantOg, wantPdf }) {
  if (!wantOg && !wantPdf) return;
  const chrome = process.env.CHROME_PATH;
  if (!chrome || !existsSync(chrome)) {
    throw new Error('CHROME_PATH is required to render OG images / PDFs');
  }

  const { default: puppeteer } = await import('puppeteer-core');
  const browser = await puppeteer.launch({
    executablePath: chrome,
    args: ['--no-sandbox', '--allow-file-access-from-files'],
  });

  try {
    for (const [lang, t] of Object.entries(LANGS)) {
      if (wantOg) {
        const page = await browser.newPage();
        await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
        await page.setContent(buildOgHtml(lang, t, assetsDir), { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const ogPath = join(outDir, 'assets', `og-${lang}.png`);
        await page.screenshot({ path: ogPath, type: 'png' });
        console.log(`og:  ${ogPath}`);
        await page.close();
      }

      if (wantPdf) {
        const page = await browser.newPage();
        await page.goto(`file://${join(outDir, lang, 'book.html')}`, { waitUntil: 'networkidle0' });
        await page.evaluate(() => document.fonts.ready);
        const pdfPath = join(outDir, lang, `hadramout-platform-book-${lang}.pdf`);
        await page.pdf({
          path: pdfPath,
          format: 'A4',
          printBackground: true,
          margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
          displayHeaderFooter: true,
          headerTemplate: '<span></span>',
          footerTemplate: `<div style="font-size:8px;width:100%;text-align:center;color:#777"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
        });
        console.log(`pdf: ${pdfPath}`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
