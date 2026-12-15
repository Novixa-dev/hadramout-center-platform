/**
 * What the Center has to review or provide before (or soon after) the public launch. Shown on the dashboard under
 * «Waiting for the Center's review». Each item links to the place where it is checked or filled in.
 * Remove an item here once the Center has approved it (and, for pages, drop its slug from PENDING_APPROVAL in StaticPage).
 */
export type ReviewItem = { key: string; label: { ar: string; en: string }; hint: { ar: string; en: string }; href: string };

export const CENTER_REVIEW: ReviewItem[] = [
  { key: 'about', label: { ar: 'نص «عن المركز»', en: '«About the Center» text' }, hint: { ar: 'مسودة كتبها فريق التطوير؛ تحتاج اعتماد المركز أو تعديله.', en: 'Drafted by the developers; needs the Center’s approval or edits.' }, href: '/ar/about' },
  { key: 'privacy', label: { ar: 'سياسة الخصوصية', en: 'Privacy policy' }, hint: { ar: 'مسودة؛ تُعتمد قبل الفهرسة في محركات البحث.', en: 'Draft; approve before search indexing.' }, href: '/ar/privacy' },
  { key: 'terms', label: { ar: 'شروط الاستخدام', en: 'Terms of use' }, hint: { ar: 'مسودة؛ تشمل شروط المتجر والتبرعات.', en: 'Draft; includes the store and donation terms.' }, href: '/ar/terms' },
  { key: 'people', label: { ar: 'أسماء مجلس الإدارة والفريق واللجان', en: 'Board, team and committee names' }, hint: { ar: 'صفحات الحوكمة جاهزة بانتظار الأسماء والصفات.', en: 'The governance pages are ready for the names and roles.' }, href: '/admin/collections/pages' },
  { key: 'donation', label: { ar: 'طرق التبرع المعتمدة', en: 'Approved ways to donate' }, hint: { ar: 'لا تُعرض بيانات تحويل قبل أن يعتمدها المركز.', en: 'No transfer details are shown until the Center approves them.' }, href: '/admin/globals/site' },
  { key: 'categories', label: { ar: 'تصنيفات الأخبار', en: 'News categories' }, hint: { ar: 'الميزة جاهزة؛ يحدد المركز قائمة التصنيفات.', en: 'Ready; the Center decides the list.' }, href: '/admin/collections/categories' },
  { key: 'spelling', label: { ar: 'مواضع الأخطاء الإملائية', en: 'Spelling mistakes' }, hint: { ar: 'محضر 28 نوفمبر ذكرها دون تحديد؛ نحتاج قائمة بالصفحات.', en: 'Mentioned in the 28 November minutes without a list; we need the pages.' }, href: '/ar/contact' },
  { key: 'partners', label: { ar: 'شعارات الشركاء وروابطهم', en: 'Partner logos and links' }, hint: { ar: 'تظهر في صفحة شركاء النجاح.', en: 'Shown on the partners page.' }, href: '/admin/collections/partners' },
  { key: 'promotions', label: { ar: 'الإعلانات الترويجية لأسبوع الإطلاق', en: 'Launch-week promotions' }, hint: { ar: 'أمثلة بكل الأشكال تنتهي وحدها صباح الاثنين؛ تُعدّل أو تُحذف من هنا.', en: 'Examples of every format, ending by themselves on Monday morning; edit or delete them here.' }, href: '/admin/collections/promotions' },
  { key: 'english', label: { ar: 'مراجعة الترجمة الإنجليزية', en: 'English translation review' }, hint: { ar: 'الترجمة آلية وموسومة؛ يراجع المترجم الصفحات الأهم أولاً.', en: 'Machine translation, labelled as such; the reviewer starts with the key pages.' }, href: '/en' },
];
