#!/usr/bin/env node
/**
 * Real-browser journeys through the admin (Payload) with every staff role: sign-in and its errors, the forgot-password
 * notice, the dashboard numbers against the database, the interface language switch (RTL ⇄ LTR, persisted), list pages
 * (relationship cells resolve, no console errors), a full editorial cycle (create a draft with the rich-text editor →
 * it is not public → publish → it is public → delete), role limits for editor and reviewer, sign-out, phone layouts,
 * and the anti-framing headers.
 *
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/admin-e2e.mjs http://localhost:3100
 *
 * WRITES DATA (a news item, an uploaded image and two staff accounts, all removed at the end), so it refuses any host but localhost/127.0.0.1:
 * run it against a throwaway seeded database (CI's smoke tier does). Needs Chrome (CHROME_PATH or a standard location).
 * Exit code 1 when a check fails.
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const base = (process.argv.slice(2).find((a) => /^https?:\/\//.test(a)) ?? '').replace(/\/$/, '');
if (!base) {
  console.error('usage: ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/admin-e2e.mjs http://localhost:<port>');
  process.exit(2);
}
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) {
  console.error('admin-e2e creates and deletes content: it only runs against localhost (a throwaway database).');
  process.exit(2);
}
const ADMIN = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
if (!ADMIN.email || !ADMIN.password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (the seeded admin).');
  process.exit(2);
}
const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find((p) => existsSync(p));
if (!chrome) {
  console.error('No Chrome found. Set CHROME_PATH.');
  process.exit(2);
}

const stamp = Date.now().toString(36);
const EDITOR = { email: `e2e-editor-${stamp}@example.org`, password: `e2e-editor-${stamp}-Pw!`, name: 'محرر الاختبار', role: 'editor' };
const REVIEWER = { email: `e2e-reviewer-${stamp}@example.org`, password: `e2e-reviewer-${stamp}-Pw!`, name: 'مراجع الاختبار', role: 'reviewer' };
const TITLE = `خبر اختبار آلي ${stamp}`;
const PNG_1PX = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
const mediaIds = [];

const results = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ok = Boolean, timeout = 20000, every = 200) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await fn();
    if (ok(last)) return last;
    await sleep(every);
  }
  throw new Error(`timed out waiting (last value: ${JSON.stringify(last)?.slice(0, 160)})`);
}
let current = '';
function check(cond, name, detail = '') {
  results.push({ journey: current, ok: Boolean(cond), name, detail: cond ? '' : String(detail) });
  if (!cond) console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  // GitHub annotation: the failure and its detail in the run summary (readable without log access)
  // on stderr: smoke-prod.sh keeps only the tail of stdout
  if (!cond && process.env.GITHUB_ACTIONS) console.error(`::error title=admin-e2e::${`${current}: ${name} — ${detail}`.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`);
}

// ── REST helpers (cookie sessions, the same API the admin uses) ──────────────────────────────────────────
async function login(user) {
  const r = await fetch(`${base}/api/users/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: user.email, password: user.password }) });
  const cookie = (r.headers.get('set-cookie') ?? '').split(';')[0];
  return { ok: r.ok, cookie, user: (await r.json().catch(() => ({}))).user };
}
const api = async (cookie, method, path, body) => {
  const r = await fetch(`${base}/api${path}`, { method, headers: { cookie, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, redirect: 'follow' });
  return { status: r.status, json: await r.json().catch(() => ({})) };
};

// real scrollbars, as CI's Chrome draws them (Puppeteer hides them by default, which hid a tablet overflow locally)
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--no-first-run', '--disable-extensions', ...(process.env.CI || process.env.LH_NO_SANDBOX ? ['--no-sandbox', '--disable-dev-shm-usage'] : [])] });

async function journey(name, fn, viewport = { width: 1366, height: 900 }) {
  current = name;
  console.log(`▶ ${name}`);
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(90000);
  await page.setViewport(viewport);
  try {
    await fn(page, ctx);
  } catch (e) {
    check(false, 'journey completed without an exception', e.message);
  } finally {
    await ctx.close().catch(() => undefined);
  }
}
const go = (page, path) => page.goto(base + path, { waitUntil: 'networkidle2' });
// Payload writes dir="RTL"/"LTR" in capitals; compare in lower case
const html = (page, attr) => page.$eval('html', (e, a) => (e.getAttribute(a) ?? '').toLowerCase(), attr);
const text = (page) => page.$eval('body', (b) => b.innerText);
async function signIn(page, user, lang = 'ar') {
  await page.setCookie({ name: 'payload-lng', value: lang, url: base });
  await go(page, '/admin/login');
  await page.type('input[type=email], input[name=email]', user.email);
  await page.type('input[type=password]', user.password);
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), page.click('button[type=submit]')]);
}
function watchErrors(page) {
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text().slice(0, 160)} @ ${page.url()}`); });
  page.on('pageerror', (e) => problems.push(`exception: ${String(e).slice(0, 160)} @ ${page.url()}`));
  page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) problems.push(`failed: ${r.url().slice(0, 120)} ${r.failure()?.errorText}`); });
  page.on('response', (r) => { if (r.status() >= 500) problems.push(`${r.status()}: ${r.url().slice(0, 120)}`); });
  return problems;
}

// Seeded state the dashboard must agree with (counted through the REST API as the admin).
const admin = await login(ADMIN);
if (!admin.ok) {
  console.error('The seeded admin cannot sign in through the API — check ADMIN_EMAIL / ADMIN_PASSWORD.');
  await browser.close();
  process.exit(1);
}
const countOf = async (slug, where = '') => (await api(admin.cookie, 'GET', `/${slug}?limit=1&depth=0${where}`)).json.totalDocs;

// 1 ── public surface of the admin ──────────────────────────────────────────────────────────────────────
await journey('sign-in page, errors, forgot password, headers', async (page) => {
  const res = await go(page, '/admin/login');
  const h = res.headers();
  check(/sameorigin/i.test(h['x-frame-options'] ?? ''), 'admin cannot be framed by other sites (X-Frame-Options)', h['x-frame-options']);
  check(/frame-ancestors 'self'/.test(h['content-security-policy'] ?? ''), 'admin CSP has frame-ancestors', h['content-security-policy']);
  check(Boolean(await page.$('.hc-logo')), "the Center's logo is on the sign-in page");
  // the browser asks for English (puppeteer's Accept-Language is en-US): the admin is still Arabic until staff choose otherwise
  check((await html(page, 'dir')) === 'rtl' && (await html(page, 'lang')) === 'ar', 'sign-in is Arabic (RTL) by default, whatever the browser language');
  await Promise.all([page.waitForFunction(() => document.documentElement.dir === 'ltr', { timeout: 30000 }), page.click('.hc-login-lang button')]);
  check((await html(page, 'lang')) === 'en', 'the sign-in screen can switch to English');
  await Promise.all([page.waitForFunction(() => document.documentElement.dir === 'rtl', { timeout: 30000 }), page.click('.hc-login-lang button')]);
  await page.type('input[type=email]', ADMIN.email);
  await page.type('input[type=password]', 'definitely-wrong-password');
  await page.click('button[type=submit]');
  await sleep(1500);
  check(page.url().includes('/admin/login'), 'a wrong password keeps you on the sign-in page');
  const toast = await waitFor(() => page.$$eval('[data-sonner-toast], .toast-error, .payload-toast-item', (els) => els.map((e) => e.textContent).join(' ')), Boolean, 8000).catch(() => '');
  check(toast.length > 0, 'a wrong password shows an error message', 'no toast');
  await go(page, '/admin/forgot');
  const t = await text(page);
  check(Boolean(await page.$('.hc-forgot')) && !(await page.$('input[type=email]')), 'forgot-password explains the real procedure (no email form while no mail provider exists)');
  check(/مدير النظام/.test(t), 'the notice tells staff to ask the administrator (Arabic by default)', t.slice(0, 120));
  const anon = await fetch(`${base}/api/users?limit=1`);
  check(anon.status === 403, 'anonymous REST cannot list users', anon.status);
  const redir = await go(page, '/admin');
  check(page.url().includes('/admin/login'), 'the dashboard redirects anonymous visitors to sign-in', redir?.status());
});

// 2 ── dashboard ───────────────────────────────────────────────────────────────────────────────────────
await journey('admin dashboard numbers and language switch', async (page) => {
  const problems = watchErrors(page);
  await signIn(page, ADMIN);
  check(page.url().replace(/\/$/, '').endsWith('/admin'), 'signed in to the dashboard', page.url());
  check(Boolean(await page.$('.hc-dash')), 'the editorial dashboard renders');
  const card = (slug) => page.$eval(`.hc-card[data-section="${slug}"]`, (c) => ({ published: Number(c.dataset.published), drafts: Number(c.dataset.drafts), shown: Number(c.querySelector('.hc-card__n').textContent.replace(/\D/g, '')) })).catch(() => null);
  const expected = await countOf('articles', '&where[status][equals]=published');
  const articles = await card('articles');
  check(articles?.published === expected && articles?.shown === expected, 'published article count equals the database', `${articles?.shown} vs ${expected}`);
  const drafts = await countOf('news', '&where[status][equals]=draft');
  check((await card('news'))?.drafts === drafts, 'news draft count equals the database', drafts);
  check(!(await page.$('.hc-dash-page ~ * .collections__card-list, .collections__card-list')), "Payload's own card list is gone: every section appears once");
  const uncategorised = await countOf('articles', '&where[status][equals]=published&where[category][exists]=false');
  // a queue with something new is a row with its count; an empty one is not listed
  const shown = await page.$eval('.hc-dash [data-key="uncat"]', (a) => Number(a.dataset.count)).catch(() => 0);
  check(shown === uncategorised, 'uncategorised-articles count equals the database', `${shown} vs ${uncategorised}`);
  const line = await page.$eval('.hc-mast__line', (p) => p.textContent).catch(() => '');
  check(/ينتظرك|لا شيء ينتظرك/.test(line), 'the masthead says how much is waiting', line);
  // the header bell and the dashboard read the same queues (src/admin/queues.ts): their totals must agree
  await page.waitForSelector('.hc-bell__btn[data-total]', { timeout: 15000 }).catch(() => undefined);
  const bell = await page.$eval('.hc-bell__btn', (b) => Number(b.dataset.total)).catch(() => null);
  const listed = await page.$$eval('.hc-dash .hc-row[data-key]:not([data-key="uncat"])', (as) => as.reduce((sum, a) => sum + Number(a.dataset.count), 0));
  check(bell === listed, 'the header bell counts what the dashboard lists as waiting', `${bell} vs ${listed}`);
  const inbox = await page.$$eval('.hc-nav-inbox__n', (ns) => ns.reduce((sum, n) => sum + Number(n.textContent.replace(/\D/g, '')), 0)).catch(() => null);
  check(inbox === listed, 'the sidebar inbox counts the same', `${inbox} vs ${listed}`);
  // the account button opens a menu (profile, sign-out) instead of leaving the page
  await page.click('.app-header__account');
  await page.waitForSelector('.hc-menu', { timeout: 5000 }).catch(() => undefined);
  await new Promise((res) => setTimeout(res, 800));
  const menu = await page.$$eval('.hc-menu a', (as) => as.map((a) => a.getAttribute('href'))).catch(() => []);
  check(page.url().replace(/\/$/, '').endsWith('/admin') && menu.includes('/admin/account') && menu.includes('/admin/logout'), 'the account button opens a menu with the profile and sign-out, on the same page', `${page.url()} ${menu.join(' ')}`);
  await page.keyboard.press('Escape');
  await new Promise((res) => setTimeout(res, 300));
  check(!(await page.$('.hc-menu')), 'Escape closes the account menu');
  // every link on the dashboard opens a page that exists
  const hrefs = [...new Set(await page.$$eval('.hc-dash a[href^="/admin"]', (as) => as.map((a) => a.getAttribute('href'))))];
  const bad = [];
  for (const h of hrefs) {
    const r = await fetch(base + h, { headers: { cookie: admin.cookie }, redirect: 'manual' });
    if (r.status >= 400) bad.push(`${h} → ${r.status}`);
  }
  check(bad.length === 0, `all ${hrefs.length} dashboard links open`, bad.join(', '));
  // interface language: one click, persisted across reloads, and back
  await Promise.all([page.waitForFunction(() => document.documentElement.dir === 'ltr', { timeout: 30000 }), page.click('.hc-actions__lang')]);
  check((await html(page, 'lang')) === 'en', 'the header switch turns the interface English (LTR)');
  await page.reload({ waitUntil: 'networkidle2' });
  const titleEn = await page.$eval('.hc-dash__title', (e) => e.textContent).catch(() => '(no title)');
  check((await html(page, 'dir')) === 'ltr' && titleEn.startsWith('Welcome'), 'English is remembered after a reload', `${await html(page, 'dir')} «${titleEn}»`);
  check(/Content language/.test(await text(page)), 'the content-language picker is labelled as such in English');
  await Promise.all([page.waitForFunction(() => document.documentElement.dir === 'rtl', { timeout: 30000 }), page.click('.hc-actions__lang')]);
  check((await html(page, 'lang')) === 'ar', 'and back to Arabic (RTL)');
  check(/لغة المحتوى/.test(await text(page)), 'the content-language picker is labelled «لغة المحتوى»');
  check(problems.length === 0, 'no console errors or failed requests on the dashboard', problems.slice(0, 3).join(' | '));
});

// 3 ── lists ───────────────────────────────────────────────────────────────────────────────────────────
await journey('list pages resolve relationships without errors', async (page) => {
  const problems = watchErrors(page);
  await signIn(page, ADMIN);
  for (const slug of ['articles', 'books', 'news', 'authors', 'messages', 'users']) {
    await go(page, `/admin/collections/${slug}`);
    const loading = await waitFor(() => page.$$eval('.table td', (tds) => tds.filter((td) => /^(Loading|يتم التحميل)/.test(td.textContent.trim())).length), (n) => n === 0, 15000).catch(() => -1);
    check(loading === 0, `${slug}: every relationship cell resolves (no stuck "Loading…")`);
  }
  // opening a document must not mark it as modified (the rich-text field once wrote its normalised HTML back on load,
  // which enabled "Save" and raised a leave-page warning on every article)
  await go(page, '/admin/collections/articles/1');
  await sleep(1500);
  check(await page.$eval('#action-save', (b) => b.disabled), 'opening an article leaves it unmodified (Save stays disabled)');
  // search box filters the list
  await go(page, '/admin/collections/articles?search=%D8%AD%D8%B6%D8%B1%D9%85%D9%88%D8%AA');
  const n = await page.$$eval('.table tbody tr', (r) => r.length);
  check(n > 0, 'searching the article list returns rows', n);
  check(problems.length === 0, 'no console errors or failed requests on 6 list pages', problems.slice(0, 3).join(' | '));
});

// 4 ── editorial cycle ─────────────────────────────────────────────────────────────────────────────────
let newsId = null;
await journey('create a draft, publish it, delete it', async (page) => {
  const problems = watchErrors(page);
  await signIn(page, ADMIN);
  await go(page, '/admin/collections/news/create');
  check(Boolean(await page.$('.hc-ed-field .field-label')), 'the body editor has its label');
  await page.type('#field-title', TITLE);
  await page.click('.hc-ed .ProseMirror');
  await page.keyboard.type('نص تجريبي يكتبه الاختبار الآلي ثم يحذفه.');
  await page.click('.hc-ed__group button[aria-label="عريض"]');
  check(await page.$eval('.hc-ed__group button[aria-label="عريض"]', (b) => b.getAttribute('aria-pressed') === 'true'), 'toolbar buttons report their state (aria-pressed)');
  await Promise.all([page.waitForFunction(() => /\/news\/\d+/.test(location.pathname), { timeout: 30000 }), page.click('#action-save')]);
  newsId = Number(page.url().match(/\/news\/(\d+)/)?.[1]);
  check(newsId > 0, 'saving a new item opens its edit page', page.url());
  const saved = await api(admin.cookie, 'GET', `/news/${newsId}?depth=0`);
  check(saved.json.title === TITLE && saved.json.status === 'draft', 'the item is stored as a draft with its title', JSON.stringify(saved.json).slice(0, 120));
  check(/<p>نص تجريبي/.test(saved.json.body ?? ''), 'the body written in the editor is stored as HTML', saved.json.body);
  const draftPublic = await fetch(`${base}/ar/news/${newsId}`);
  check(draftPublic.status === 404, 'a draft is not public', draftPublic.status);
  const anonApi = await fetch(`${base}/api/news/${newsId}`);
  check(anonApi.status === 404 || anonApi.status === 403, 'a draft is not readable through the anonymous API', anonApi.status);
  // publish through the status field (react-select)
  await page.click('#field-status .rs__control');
  await page.waitForSelector('.rs__option');
  await page.evaluate(() => [...document.querySelectorAll('.rs__option')].find((o) => o.textContent.trim() === 'منشور')?.click());
  await page.click('#action-save');
  const published = await waitFor(async () => (await api(admin.cookie, 'GET', `/news/${newsId}?depth=0`)).json.status, (s) => s === 'published');
  check(published === 'published', 'changing the status to «منشور» and saving publishes it');
  const pub = await waitFor(() => fetch(`${base}/ar/news/${newsId}`).then((r) => r.status), (s) => s === 200, 20000).catch((e) => e.message);
  check(pub === 200, 'the published item is public', pub);
  // delete from the document menu (admin only)
  await go(page, `/admin/collections/news/${newsId}`);
  await page.click('.doc-controls__popup .popup-button, .doc-controls__dots');
  await page.waitForSelector('#action-delete');
  await page.click('#action-delete');
  await page.waitForSelector('#confirm-action');
  await Promise.all([page.waitForFunction(() => /\/collections\/news\/?$/.test(location.pathname) || /\/collections\/news\?/.test(location.href), { timeout: 30000 }), page.click('#confirm-action')]);
  const gone = await api(admin.cookie, 'GET', `/news/${newsId}?depth=0`);
  check(gone.status === 404, 'deleting removes it', gone.status);
  if (gone.status === 404) newsId = null;
  check(problems.length === 0, 'no console errors or failed requests during the cycle', problems.slice(0, 3).join(' | '));
});

// 5 ── roles ───────────────────────────────────────────────────────────────────────────────────────────
const created = [];
for (const u of [EDITOR, REVIEWER]) {
  const r = await api(admin.cookie, 'POST', '/users', u);
  if (r.status === 201) created.push(r.json.doc.id);
  else console.log(`  (could not create ${u.role}: ${r.status} ${JSON.stringify(r.json).slice(0, 120)})`);
}

await journey('editor: content yes, users and deletion no', async (page) => {
  const ed = await login(EDITOR);
  check(ed.ok, 'an editor can sign in');
  const users = await api(ed.cookie, 'GET', '/users?limit=10&depth=0');
  check(users.json.totalDocs === 1 && users.json.docs?.[0]?.email === EDITOR.email, 'an editor sees only their own account', JSON.stringify(users.json.totalDocs));
  const promote = await api(ed.cookie, 'PATCH', `/users/${ed.user.id}`, { role: 'admin' });
  const after = await api(admin.cookie, 'GET', `/users/${ed.user.id}?depth=0`);
  check(after.json.role === 'editor', 'an editor cannot make themself admin', `${promote.status} → ${after.json.role}`);
  const anyNews = (await api(ed.cookie, 'GET', '/news?limit=1&depth=0')).json.docs?.[0];
  const del = await api(ed.cookie, 'DELETE', `/news/${anyNews.id}`);
  check(del.status === 403, 'an editor cannot delete content (admins only)', del.status);
  const create = await api(ed.cookie, 'POST', '/users', { email: `x-${stamp}@example.org`, password: 'abcdefgh12345', name: 'x', role: 'admin' });
  check(create.status === 403, 'an editor cannot create accounts', create.status);
  // uploads: a raster image is accepted (and resized), an SVG (can carry script, served from this origin) is refused
  const upload = async (name, type, bytes) => {
    const fd = new FormData();
    fd.append('file', new Blob([bytes], { type }), name);
    fd.append('_payload', JSON.stringify({ alt: 'صورة اختبار آلي' }));
    const r = await fetch(`${base}/api/media`, { method: 'POST', headers: { cookie: ed.cookie }, body: fd });
    return { status: r.status, json: await r.json().catch(() => ({})) };
  };
  const png = await upload(`e2e-${stamp}.png`, 'image/png', PNG_1PX);
  check(png.status === 201 && png.json.doc?.mimeType === 'image/png', 'an editor can upload an image', `${png.status} ${JSON.stringify(png.json).slice(0, 120)}`);
  if (png.json.doc?.id) {
    const file = await fetch(base + png.json.doc.url);
    check(file.ok && /image\/png/.test(file.headers.get('content-type') ?? ''), 'the uploaded image is served', file.status);
    mediaIds.push(png.json.doc.id);
  }
  const svg = await upload(`e2e-${stamp}.svg`, 'image/svg+xml', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'));
  check(svg.status >= 400, 'an SVG upload is refused (script in a same-origin file)', svg.status);
  if (svg.json.doc?.id) mediaIds.push(svg.json.doc.id);
  // own password: a user can change it and sign in with the new one only
  const newPw = `${EDITOR.password}-2`;
  const pw = await api(ed.cookie, 'PATCH', `/users/${ed.user.id}`, { password: newPw });
  check(pw.status === 200, 'a user can change their own password', pw.status);
  check(!(await login(EDITOR)).ok && (await login({ ...EDITOR, password: newPw })).ok, 'only the new password works afterwards');
  EDITOR.password = newPw;
  await signIn(page, EDITOR);
  check(Boolean(await page.$('.hc-dash')) && (await page.$eval('.hc-badge', (b) => b.textContent)) === 'محرر', 'the dashboard shows the editor role');
  check(!(await page.$('.hc-quick a[href="/admin/collections/users"]')), 'no "users and roles" shortcut for editors');
  await go(page, `/admin/collections/news/${anyNews.id}`);
  await page.click('.doc-controls__popup .popup-button, .doc-controls__dots').catch(() => undefined);
  await sleep(400);
  check(!(await page.$('#action-delete')), 'the delete action is not offered to editors');
});

await journey('reviewer: translations only', async (page) => {
  const rv = await login(REVIEWER);
  check(rv.ok, 'a reviewer can sign in');
  const target = (await api(admin.cookie, 'GET', '/articles?limit=1&depth=0&where[status][equals]=published')).json.docs[0];
  const before = target.title;
  const pub = await api(rv.cookie, 'PATCH', `/articles/${target.id}?locale=ar`, { status: 'draft', title: 'تغيير غير مسموح' });
  const after = (await api(admin.cookie, 'GET', `/articles/${target.id}?depth=0&locale=ar`)).json;
  check(after.status === 'published' && after.title === before, 'a reviewer cannot unpublish or change the Arabic original', `${pub.status} ${after.status} ${after.title?.slice(0, 30)}`);
  await signIn(page, REVIEWER);
  check((await page.$eval('.hc-badge', (b) => b.textContent)) === 'مراجع ترجمة', 'the dashboard shows the reviewer role');
  check(!(await page.$('.hc-add, .hc-launch a')), 'reviewers get no "add" buttons');
  await go(page, `/admin/collections/articles/${target.id}`);
  await page.waitForSelector('.hc-ed-field');
  check(Boolean(await page.$('.hc-ed-field.read-only')) && (await page.$eval('.hc-ed .ProseMirror', (e) => e.getAttribute('contenteditable'))) === 'false', 'the Arabic body is read-only for a reviewer');
  check(!(await page.$('.hc-ed__bar')), 'no formatting toolbar on a read-only body');
  await go(page, `/admin/collections/articles/${target.id}?locale=en`);
  await page.waitForSelector('.hc-ed .ProseMirror');
  check((await page.$eval('.hc-ed .ProseMirror', (e) => e.getAttribute('contenteditable'))) === 'true', 'the English body is editable for a reviewer');
});

// 6 ── phone layouts ───────────────────────────────────────────────────────────────────────────────────
await journey('phone: no overflow, header controls do not overlap', async (page) => {
  await signIn(page, ADMIN);
  // the bottom bar: five places within the thumb's reach, a sheet of things to create, out of the way while typing
  await page.waitForSelector('.hc-dock', { timeout: 15000 }).catch(() => undefined);
  const dock = await page.$$eval('.hc-dock > *', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, bottom: r.bottom }; })).catch(() => []);
  check(dock.length === 5 && dock.every((d) => d.w >= 44 && d.h >= 44 && d.bottom <= 844), 'the bottom bar has five full-size targets on screen', JSON.stringify(dock));
  await page.click('.hc-dock__create');
  await sleep(300);
  check((await page.$$eval('.hc-sheet[open] .hc-launch a', (as) => as.length)) === 8, 'the bar opens the create sheet');
  await page.keyboard.press('Escape');
  await sleep(200);
  check(!(await page.$('.hc-sheet[open]')), 'Escape closes it');
  await go(page, '/admin/collections/news/create');
  await page.waitForSelector('#field-title');
  await page.focus('#field-title');
  check((await page.$eval('.hc-dock', (d) => getComputedStyle(d).display)) === 'none', 'the bar steps aside while typing');
  const bad = [];
  for (const lang of ['ar', 'en']) {
    await page.setCookie({ name: 'payload-lng', value: lang, url: base });
    for (const p of ['/admin', '/admin/collections/articles', '/admin/collections/articles/1', '/admin/account', '/admin/collections/users', '/admin/collections/news', '/admin/collections/media', '/admin/backups', '/admin/globals/settings']) {
      try {
        await go(page, p);
      } catch (e) {
        bad.push(`${lang} ${p}: ${e.message}`);
        continue;
      }
      const r = await page.evaluate(() => {
        // against the device width, not innerWidth: a phone's layout viewport grows to fit content that overflows it, so
        // innerWidth grew with the overflow and this check could never fail (a 422 px list page passed on a 390 px phone)
        const over = document.documentElement.scrollWidth - 390;
        const box = (s) => document.querySelector(s)?.getBoundingClientRect();
        const loc = box('.app-header__localizer .localizer-button');
        const nav = box('.app-header__step-nav-wrapper'); // the visible (clipping) box of the breadcrumb
        const overlap = loc && nav && loc.width > 0 && !(loc.right <= nav.left || loc.left >= nav.right);
        return { over, overlap };
      });
      if (r.over > 0) bad.push(`${lang} ${p}: ${r.over}px overflow`);
      if (r.overlap) bad.push(`${lang} ${p}: language picker covers the breadcrumb`);
    }
  }
  check(bad.length === 0, 'dashboard, lists, edit, account, backups and settings fit a 390 px phone in Arabic and English', bad.join(' | '));
}, { width: 390, height: 844, isMobile: true, hasTouch: true });

// 6b ── the sections menu as a phone drawer, in both directions ───────────────────────────────────────────
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const drawerState = (page) => page.evaluate(() => {
  const nav = document.querySelector('.nav');
  const r = nav?.getBoundingClientRect();
  const wrap = document.querySelector('.template-default__wrap')?.getBoundingClientRect();
  const cs = nav && getComputedStyle(nav);
  return {
    open: Boolean(nav?.classList.contains('nav--nav-open')),
    visible: cs?.visibility === 'visible',
    left: Math.round(r?.left ?? -1), right: Math.round(r?.right ?? -1), width: Math.round(r?.width ?? 0), height: Math.round(r?.height ?? 0),
    links: [...(nav?.querySelectorAll('a.nav__link') ?? [])].filter((a) => { const b = a.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= 390; }).length,
    pageWidth: Math.round(wrap?.width ?? 0),
    scrim: Boolean(document.querySelector('.hc-scrim')),
    inert: Boolean(document.querySelector('.template-default__wrap')?.inert),
    focusInNav: Boolean(document.activeElement?.closest('.nav')),
    scrollLocked: getComputedStyle(document.documentElement).overflow === 'hidden',
    docWidth: document.documentElement.scrollWidth,
  };
});
// waits for the drawer to open or close and its 0.26 s slide to settle (CI machines are slower than a laptop)
const drawerSettled = async (page, open) => {
  await page.waitForFunction((want) => {
    const nav = document.querySelector('.nav');
    if (!nav || nav.classList.contains('nav--nav-open') !== want) return false;
    const r = nav.getBoundingClientRect();
    const onScreen = r.left >= -1 && r.right <= window.innerWidth + 1;
    return want ? onScreen && getComputedStyle(nav).transform === 'none' : !onScreen || getComputedStyle(nav).visibility === 'hidden';
  }, { timeout: 15000 }, open).catch(() => undefined);
  if (open) await page.waitForFunction(() => Boolean(document.activeElement?.closest('.nav')), { timeout: 3000 }).catch(() => undefined);
  await sleep(100);
};
for (const lang of ['ar', 'en']) {
  await journey(`phone menu drawer (${lang})`, async (page) => {
    const problems = watchErrors(page);
    await signIn(page, ADMIN, lang);
    await page.waitForSelector('.hc-dock');
    let s = await drawerState(page);
    check(!s.open && !s.visible && s.pageWidth === 390, 'closed: the menu is hidden and the page has the full width', JSON.stringify(s));
    // from the bottom bar
    await page.click('.hc-dock button[aria-expanded]');
    await drawerSettled(page, true);
    s = await drawerState(page);
    check(s.open && s.visible, 'the bar\'s «sections» button opens the menu', JSON.stringify(s));
    check(s.left >= 0 && s.right <= 390 && s.width >= 280 && s.width < 390 && s.height >= 840, 'the drawer is on screen, full height, narrower than the phone', JSON.stringify(s));
    check(lang === 'ar' ? s.right === 390 : s.left === 0, `it slides in from the ${lang === 'ar' ? 'right (Arabic)' : 'left (English)'}, the side of the ☰ button`, `${s.left}..${s.right}`);
    check(s.links >= 10, 'the section links are visible inside it', s.links);
    check(s.pageWidth === 390, 'the page behind keeps its width (not squeezed)', s.pageWidth);
    check(s.scrim && s.inert && s.scrollLocked, 'a backdrop covers the page, which neither scrolls nor takes focus', JSON.stringify(s));
    check(s.focusInNav, 'focus moves into the menu');
    check(s.docWidth <= 390, 'no sideways scroll while it is open', s.docWidth);
    const hits = await page.evaluate(() => {
      const link = document.querySelector('.nav a.nav__link[href$="/collections/articles"]')?.getBoundingClientRect();
      const at = (x, y) => document.elementFromPoint(x, y);
      return {
        link: link ? Boolean(at(link.left + link.width / 2, link.top + link.height / 2)?.closest('.nav')) : false,
        page: Boolean(at(document.documentElement.dir === 'rtl' || document.documentElement.dir === 'RTL' ? 20 : 370, 400)?.closest('.hc-scrim')),
        bar: getComputedStyle(document.querySelector('.hc-dock')).display,
      };
    });
    check(hits.link, 'the drawer is above its backdrop (its links take the tap)', JSON.stringify(hits));
    check(hits.page && hits.bar === 'none', 'the backdrop takes taps beside it and the bottom bar steps aside', JSON.stringify(hits));
    await page.keyboard.press('Escape');
    await drawerSettled(page, false);
    s = await drawerState(page);
    check(!s.open && !s.scrim && !s.inert && !s.scrollLocked, 'Escape closes it and frees the page', JSON.stringify(s));
    // from the header ☰, closed by the backdrop
    await page.click('.app-header__mobile-nav-toggler');
    await drawerSettled(page, true);
    check((await drawerState(page)).open, 'the header ☰ opens it too');
    await page.mouse.click(lang === 'ar' ? 20 : 370, 400);
    await drawerSettled(page, false);
    check(!(await drawerState(page)).open, 'tapping the backdrop closes it');
    // the ✕ inside the drawer
    await page.click('.hc-dock button[aria-expanded]');
    await drawerSettled(page, true);
    await page.click('.nav__mobile-close');
    await drawerSettled(page, false);
    check(!(await drawerState(page)).open, 'the ✕ in the drawer closes it');
    // following a link navigates and closes it
    await page.click('.hc-dock button[aria-expanded]');
    await drawerSettled(page, true);
    await Promise.all([page.waitForFunction(() => location.pathname.endsWith('/collections/articles'), { timeout: 30000 }), page.click('.nav a.nav__link[href$="/collections/articles"]')]);
    await drawerSettled(page, false);
    s = await drawerState(page);
    check(!s.open && s.pageWidth === 390, 'a link opens its section and the drawer closes', JSON.stringify(s));
    check(problems.length === 0, 'no console errors or failed requests', problems.slice(0, 3).join(' | '));
  }, PHONE);
}

// 6c ── lists as cards, the backups page on a phone, header controls apart ───────────────────────────────────
await journey('phone: list cards, backups page, header controls', async (page) => {
  await signIn(page, ADMIN);
  await go(page, '/admin/collections/articles');
  await page.waitForSelector('.table tbody tr');
  const cards = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.collection-list .table tbody tr')];
    const head = document.querySelector('.collection-list .table thead');
    return {
      n: rows.length,
      head: head ? getComputedStyle(head).display : 'none',
      grid: rows.every((r) => getComputedStyle(r).display === 'grid'),
      inside: rows.every((r) => { const b = r.getBoundingClientRect(); return b.left >= 0 && b.right <= 390; }),
      title: rows.every((r) => (r.querySelector('td.cell-title a')?.textContent ?? '').trim().length > 0),
      check: rows.every((r) => { const c = r.querySelector('.cell-_select input')?.getBoundingClientRect(); return c && c.width > 0; }),
    };
  });
  check(cards.n > 0 && cards.head === 'none' && cards.grid, 'a list is a column of cards (no table header) on a phone', JSON.stringify(cards));
  check(cards.inside, 'every card fits the screen');
  check(cards.title && cards.check, 'each card has its title and a working checkbox', JSON.stringify(cards));
  const href = await page.$eval('.table tbody tr td.cell-title a', (a) => a.getAttribute('href'));
  const box = await page.$eval('.table tbody tr', (r) => { const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.bottom - 10 }; });
  await Promise.all([page.waitForFunction((h) => location.pathname === h, { timeout: 30000 }, href), page.mouse.click(box.x, box.y)]);
  check(page.url().endsWith(href), 'tapping anywhere on a card opens the document', page.url());
  await go(page, '/admin/collections/articles');
  await page.waitForSelector('.table tbody tr .cell-_select input');
  await page.click('.table tbody tr .cell-_select input');
  await page.waitForFunction(() => document.querySelector('.table tbody tr .cell-_select input')?.checked, { timeout: 5000 }).catch(() => undefined);
  check(page.url().includes('/collections/articles') && !/\/articles\/\d+/.test(page.url()) && (await page.$eval('.table tbody tr .cell-_select input', (i) => i.checked)), 'the checkbox selects the row without opening it', page.url());

  await go(page, '/admin/backups');
  await page.waitForSelector('.hc-backups');
  await page.waitForSelector('.hc-dock', { timeout: 15000 }).catch(() => undefined); // mounted after hydration
  const bk = await page.evaluate(() => ({
    dock: Boolean(document.querySelector('.hc-dock')),
    bell: Boolean(document.querySelector('.hc-bell__btn')),
    small: [...document.querySelectorAll('.hc-backups .btn, .hc-backups input:not([type=checkbox])')].map((e) => Math.round(e.getBoundingClientRect().height)).filter((h) => h < 44),
  }));
  check(bk.dock && bk.bell, 'the backups page has the bottom bar and the header controls like every page', JSON.stringify(bk));
  check(bk.small.length === 0, 'its buttons and fields are full-size touch targets', JSON.stringify(bk.small));

  for (const p of ['/admin', '/admin/collections/articles', '/admin/backups']) {
    await go(page, p);
    await page.waitForSelector('.hc-dock', { timeout: 15000 }).catch(() => undefined);
    await sleep(300);
    const clash = await page.evaluate(() => {
      const boxes = ['.app-header__mobile-nav-toggler', '.hc-actions__lang', '.hc-bell__btn', '.app-header__localizer .localizer-button', '.app-header__account']
        .map((s) => [s, document.querySelector(s)?.getBoundingClientRect()]).filter(([, b]) => b && b.width > 0);
      const out = [];
      for (let i = 0; i < boxes.length; i++) {
        const [, b] = boxes[i];
        if (b.left < 0 || b.right > 390) out.push(`${boxes[i][0]} off screen`);
        for (let j = i + 1; j < boxes.length; j++) { const [, c] = boxes[j]; if (b.left < c.right - 1 && c.left < b.right - 1 && b.top < c.bottom - 1 && c.top < b.bottom - 1) out.push(`${boxes[i][0]} × ${boxes[j][0]}`); }
      }
      return out;
    });
    check(clash.length === 0, `${p}: the header controls are on screen and do not overlap`, clash.join(', '));
  }
}, PHONE);

// 6d ── tablet and desktop keep the sidebar beside the page ───────────────────────────────────────────────
await journey('tablet and desktop: the sidebar sits beside the page', async (page) => {
  await signIn(page, ADMIN);
  for (const width of [820, 1366]) {
    await page.setViewport({ width, height: 900 });
    await go(page, '/admin');
    await page.waitForSelector('.nav.nav--nav-hydrated', { timeout: 15000 }).catch(() => undefined);
    await sleep(500); // the saved open/closed preference arrives asynchronously
    if (!(await page.$('.nav.nav--nav-open'))) {
      await page.click('.template-default__nav-toggler, .app-header__mobile-nav-toggler').catch(() => undefined);
      await page.waitForSelector('.nav.nav--nav-open', { timeout: 10000 }).catch(() => undefined);
      await sleep(400); // the grid column animates open
    }
    const s = await page.evaluate(() => {
      const nav = document.querySelector('.nav'); const r = nav.getBoundingClientRect();
      const w = document.querySelector('.template-default__wrap').getBoundingClientRect();
      // clientWidth: the window less a classic scrollbar (CI's Chrome draws one, 15 px; a laptop's often overlays it)
      return { pos: getComputedStyle(nav).position, open: nav.classList.contains('nav--nav-open'), nav: Math.round(r.width), page: Math.round(w.width), room: document.documentElement.clientWidth, doc: document.documentElement.scrollWidth, dock: getComputedStyle(document.querySelector('.hc-dock') ?? document.body).display };
    });
    check(s.open && s.pos !== 'fixed' && s.nav > 150 && s.page >= s.room - s.nav - 2 && s.doc <= s.room, `${width} px: the open sidebar is a column beside the page, which keeps the rest of the width`, JSON.stringify(s));
    check(s.dock === 'none', `${width} px: no phone bar`, s.dock);
  }
  // with the sidebar open a tablet leaves the page ~530 px: nothing may push past it
  await page.setViewport({ width: 820, height: 900 });
  const over = [];
  for (const p of ['/admin/collections/articles', '/admin/collections/articles/1', '/admin/collections/users', '/admin/backups', '/admin/account']) {
    await go(page, p);
    await page.waitForSelector('.nav.nav--nav-hydrated', { timeout: 15000 }).catch(() => undefined);
    await sleep(500);
    if (!(await page.$('.nav.nav--nav-open'))) {
      await page.click('.template-default__nav-toggler, .app-header__mobile-nav-toggler').catch(() => undefined);
      await page.waitForSelector('.nav.nav--nav-open', { timeout: 10000 }).catch(() => undefined);
      await sleep(400);
    }
    const r = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, room: document.documentElement.clientWidth }));
    if (r.doc > r.room) over.push(`${p}: ${r.doc - r.room}px`);
  }
  check(over.length === 0, '820 px with the sidebar open: lists, edit, users, backups and account do not scroll sideways', over.join(', '));
});

// 7 ── sign-out ────────────────────────────────────────────────────────────────────────────────────────
await journey('sign-out ends the session', async (page) => {
  await signIn(page, ADMIN);
  await go(page, '/admin/logout');
  await sleep(1500);
  await go(page, '/admin');
  check(page.url().includes('/admin/login'), 'after signing out the dashboard asks to sign in again', page.url());
});

// ── cleanup ───────────────────────────────────────────────────────────────────────────────────────────
if (newsId) await api(admin.cookie, 'DELETE', `/news/${newsId}`);
for (const id of created) await api(admin.cookie, 'DELETE', `/users/${id}`);
for (const id of mediaIds) await api(admin.cookie, 'DELETE', `/media/${id}`);
await browser.close();

const failed = results.filter((r) => !r.ok);
const byJourney = new Map();
for (const r of results) { const s = byJourney.get(r.journey) ?? { ok: 0, bad: 0 }; if (r.ok) s.ok++; else s.bad++; byJourney.set(r.journey, s); }
console.log('\n' + [...byJourney].map(([j, s]) => `${s.bad ? '✗' : '✓'} ${j.padEnd(52)} ${s.ok} ok${s.bad ? `, ${s.bad} failed` : ''}`).join('\n'));
console.log(`\nadmin e2e on ${base}: ${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
