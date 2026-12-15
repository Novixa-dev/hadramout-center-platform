#!/usr/bin/env node
/**
 * Launch-week showcase promotions: every format (bar, card, popup, corner), on different pages and devices, with
 * different time windows (one hour, a few hours, until a set end, scheduled for later, already ended), so the Center can
 * see how each one behaves on the live site during the release window.
 *
 * They only point at what the site really offers and state no fact that is not already on those pages.
 * Idempotent: a promotion with the same headline is updated, not duplicated. `--remove` deletes all of them.
 *
 *   HC_URL=https://hadramout-center.novixa.dev HC_EMAIL=… HC_PASSWORD=… node scripts/demo-promotions.mjs [--until 2026-12-14T06:00:00+03:00] [--remove]
 *
 * Credentials come from the environment only (never commit them); the account must be an admin or editor.
 */
const base = (process.env.HC_URL || '').replace(/\/$/, '');
const email = process.env.HC_EMAIL;
const password = process.env.HC_PASSWORD;
if (!base || !email || !password) {
  console.error('set HC_URL, HC_EMAIL and HC_PASSWORD');
  process.exit(2);
}
const args = process.argv.slice(2);
const remove = args.includes('--remove');
const untilArg = args[args.indexOf('--until') + 1];
const until = Date.parse(args.includes('--until') ? untilArg : '2026-12-14T06:00:00+03:00');
if (!Number.isFinite(until)) throw new Error('bad --until');

const now = Date.now();
const H = 3_600_000;
const at = (ms) => new Date(ms).toISOString();
const always = { start: now - 5 * 60_000, end: until };

/** [headline, fields, window] */
const PROMOS = [
  // top bars: one at a time per page; the page-targeted and higher-priority one wins
  ['منصة مركز حضرموت الجديدة: ابحثوا في أكثر من 1,500 مادة من أرشيف المركز', { format: 'bar', kind: 'notice', tone: 'brand', ctaLabel: 'ابدأ البحث', ctaUrl: '/search', priority: 20 }, { start: now - 5 * 60_000, end: now + H }],
  ['مجلة حضرموت الثقافية: أعدادها متاحة للقراءة والتنزيل', { format: 'bar', kind: 'release', tone: 'brand', ctaLabel: 'تصفّح الأعداد', ctaUrl: '/magazines', priority: 10 }, { start: now + H, end: Math.min(until, now + 20 * H) }],
  ['شاركوا بأبحاثكم ومقالاتكم في مجلة حضرموت الثقافية', { format: 'bar', kind: 'call', tone: 'gold', ctaLabel: 'طريقة المشاركة', ctaUrl: '/submit', priority: 10 }, { start: Math.min(until - H, now + 20 * H), end: until }],
  ['إصدارات المركز متاحة للطلب من المتجر', { format: 'bar', kind: 'store', tone: 'gold', ctaLabel: 'إلى المتجر', ctaUrl: '/store', priority: 30, targeting: { pages: ['books', 'store'], device: 'all' } }, always],
  ['احفظوا المقالات واقرؤوها لاحقاً حتى دون اتصال', { format: 'bar', kind: 'notice', tone: 'paper', ctaLabel: 'المحفوظات', ctaUrl: '/saved', priority: 25, targeting: { pages: ['articles', 'magazines'], device: 'mobile' } }, always],

  // in-page cards: home page and reading pages
  ['ادعموا مشاريع المركز في التوثيق والبحث والنشر', { format: 'card', kind: 'donation', tone: 'brand', text: 'سجلوا نية التبرع، ويتواصل معكم المركز بطرق التحويل المعتمدة. لا يُخصم أي مبلغ عبر الموقع.', ctaLabel: 'منصة التبرعات', ctaUrl: '/donate', priority: 10, targeting: { pages: ['home'], device: 'all' } }, always],
  ['اكتبوا لمجلة حضرموت الثقافية', { format: 'card', kind: 'call', tone: 'paper', text: 'تستقبل المجلة الأبحاث والمقالات في تاريخ حضرموت وتراثها وثقافتها. تعرّفوا على شروط النشر وطريقة الإرسال.', ctaLabel: 'شروط المشاركة', ctaUrl: '/submit', priority: 10, targeting: { pages: ['articles', 'magazines'], device: 'all' } }, always],
  ['اطلبوا إصدارات المركز من المتجر الإلكتروني', { format: 'card', kind: 'store', tone: 'gold', text: 'أضيفوا الكتب إلى السلة وأرسلوا الطلب، ويتواصل معكم فريق المركز بالتوفر وطريقة الدفع.', ctaLabel: 'تصفّح الكتب', ctaUrl: '/store', priority: 10, targeting: { pages: ['books'], device: 'all' } }, always],
  ['منتدى عميد الوفاء الثقافي: الجلسات بالصوت والصورة', { format: 'card', kind: 'event', tone: 'brand', text: 'شاهدوا تسجيلات جلسات المنتدى في صفحته.', ctaLabel: 'صفحة المنتدى', ctaUrl: '/forum', priority: 10, targeting: { pages: ['events', 'forum', 'videos'], device: 'all' } }, always],
  ['تابعوا الإعلانات الرسمية للمركز', { format: 'card', kind: 'notice', tone: 'paper', text: 'المواعيد والقرارات والدعوات الرسمية في صفحة واحدة.', ctaLabel: 'الإعلانات الرسمية', ctaUrl: '/announcements', priority: 10, targeting: { pages: ['news'], device: 'all' } }, { start: now + 30 * 60_000, end: now + 2.5 * H }],

  // popups: after a delay or after scrolling, a bottom sheet on phones
  ['أرشيف علمي مفتوح لتاريخ حضرموت وتراثها', { format: 'popup', kind: 'notice', tone: 'brand', text: 'ابحثوا في المقالات والكتب وأعداد المجلة، واستشهدوا بأي مادة بنقرة، واقرؤوها بالعربية والإنجليزية.', ctaLabel: 'جولة في الأرشيف', ctaUrl: '/search', priority: 10, targeting: { pages: ['home'], device: 'all' }, behaviour: { dismissible: true, hideDays: 1, frequency: 'session', trigger: 'delay', delay: 6 } }, always],
  ['أرسلوا طلبكم، ويتواصل معكم المركز', { format: 'popup', kind: 'store', tone: 'gold', text: 'اختاروا الإصدارات وأرسلوا الطلب. الموقع لا يستلم أموالاً: يؤكد فريق المركز التوفر وطريقة الدفع.', ctaLabel: 'كيف يعمل الطلب', ctaUrl: '/store', priority: 10, targeting: { pages: ['store'], device: 'all' }, behaviour: { dismissible: true, hideDays: 0, frequency: 'session', trigger: 'scroll', delay: 3 } }, always],

  // corner notices: small, closable
  ['انضموا إلى متطوعي المركز', { format: 'corner', kind: 'volunteer', tone: 'paper', text: 'شاركوا بوقتكم وخبرتكم في أنشطة المركز.', ctaLabel: 'بوابة التطوع', ctaUrl: '/volunteer', priority: 10, targeting: { pages: ['articles', 'books', 'events'], device: 'desktop' }, behaviour: { dismissible: true, hideDays: 1, frequency: 'session', trigger: 'scroll', delay: 3 } }, always],
  ['شاركونا ملاحظاتكم على المنصة الجديدة', { format: 'corner', kind: 'notice', tone: 'brand', text: 'رأيكم يساعدنا على تحسينها في أيامها الأولى.', ctaLabel: 'تواصلوا معنا', ctaUrl: '/contact', priority: 10, targeting: { pages: [], device: 'mobile' }, behaviour: { dismissible: true, hideDays: 1, frequency: 'session', trigger: 'delay', delay: 15 } }, always],
  ['مكتبة المرئيات: محاضرات المركز وندواته', { format: 'corner', kind: 'event', tone: 'brand', text: 'تسجيلات الفعاليات في مكان واحد.', ctaLabel: 'المرئيات', ctaUrl: '/videos', priority: 20, targeting: { pages: ['home', 'news'], device: 'desktop' }, behaviour: { dismissible: true, hideDays: 0, frequency: 'session', trigger: 'delay', delay: 10 } }, { start: now + H, end: now + 4 * H }],

  // already ended: shows the "ended" state in the dashboard, never on the site
  ['حملة منتهية: مثال على إعلان انتهى موعده', { format: 'card', kind: 'notice', tone: 'paper', text: 'يبقى في لوحة التحكم بحالة «انتهى»، ولا يظهر للزوار.', priority: 0, targeting: { pages: ['home'], device: 'all' } }, { start: now - 3 * H, end: now - H }],
];

async function api(path, init = {}) {
  const res = await fetch(base + path, { ...init, headers: { 'content-type': 'application/json', ...(token ? { authorization: `JWT ${token}` } : {}), ...init.headers } });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!res.ok) throw new Error(`${init.method || 'GET'} ${path} → ${res.status}: ${typeof body === 'string' ? body.slice(0, 200) : JSON.stringify(body).slice(0, 400)}`);
  return body;
}

let token = '';
token = (await api('/api/users/login', { method: 'POST', body: JSON.stringify({ email, password }) })).token;

let created = 0, updated = 0, removed = 0;
for (const [headline, fields, w] of PROMOS) {
  const found = await api(`/api/promotions?locale=ar&depth=0&limit=1&where[headline][equals]=${encodeURIComponent(headline)}`);
  const existing = found.docs?.[0];
  if (remove) {
    if (existing) {
      await api(`/api/promotions/${existing.id}`, { method: 'DELETE' });
      removed++;
    }
    continue;
  }
  const data = { headline, status: 'published', startAt: at(w.start), endAt: at(w.end), targeting: { pages: [], device: 'all' }, ...fields };
  if (existing) {
    await api(`/api/promotions/${existing.id}?locale=ar`, { method: 'PATCH', body: JSON.stringify(data) });
    updated++;
  } else {
    await api('/api/promotions?locale=ar', { method: 'POST', body: JSON.stringify(data) });
    created++;
  }
  console.log(`${remove ? 'removed' : 'ok'}  ${fields.format.padEnd(6)} ${at(w.start).slice(5, 16)} → ${at(w.end).slice(5, 16)}  ${headline}`);
}
console.log(remove ? `removed ${removed}` : `created ${created}, updated ${updated} (until ${at(until)})`);
