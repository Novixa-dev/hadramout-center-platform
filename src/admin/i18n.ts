/**
 * Strings of the admin's own components (dashboard, editor, header), in the admin's two interface languages.
 * Payload's built-in screens come from @payloadcms/translations; ADMIN_TRANSLATIONS below only overrides the few of its
 * phrases that read wrong for this project. Arabic is the reference: every key must exist in both (unit-tested).
 */

export type AdminLang = 'ar' | 'en';
export const adminLang = (language: string | undefined): AdminLang => (language === 'en' ? 'en' : 'ar');

const EDITOR = {
  ar: {
    toolbar: 'أدوات التنسيق',
    loading: 'جارٍ تحميل المحرّر…',
    bold: 'عريض', boldShort: 'ع',
    italic: 'مائل', italicShort: 'مائل',
    underline: 'تسطير', underlineShort: 'U',
    h2: 'عنوان رئيسي', h2Short: 'عنوان',
    h3: 'عنوان فرعي', h3Short: 'فرعي',
    bullets: 'قائمة نقطية', bulletsShort: '• قائمة',
    numbers: 'قائمة رقمية', numbersShort: '1. قائمة',
    quote: 'اقتباس',
    link: 'إضافة رابط أو تعديله', linkShort: 'رابط',
    image: 'إدراج صورة', imageShort: 'صورة',
    rule: 'فاصل أفقي',
    scholarlyAssist: 'ضبط الترقيم والطباعة التراثية', scholarlyAssistShort: '« » ضبط',
    scholarlyQuotes: 'أقواس تنصيص تراثية « »', scholarlyQuotesShort: '« »',
    footnote: 'إدراج حاشية أو إحالة [1]', footnoteShort: '[1]',
    translateContent: 'ترجمة المحتوى آلياً', translateContentShort: '🌐 ترجمة',
    translateConfirm: 'هل تريد ترجمة المحتوى الحالي آلياً؟ سيتم استبدال النص الحالي بمسودة مترجمة للمراجعة والتدقيق.',
    translateSuccess: 'تم توليد مسودة الترجمة بنجاح للمراجعة والاعتماد.',
    translateUnavailable: 'خدمة الترجمة التلقائية غير مفعلة على هذا الخادم.',
    normalizerSuccess: 'تم ضبط الترقيم والأقواس التراثية بنجاح.',
    fullscreen: 'وضع ملء الشاشة / التركيز', fullscreenExit: 'إنهاء وضع ملء الشاشة',
    wordCount: '{words} كلمة',
    charCount: '{chars} حرف',
    readingTime: 'قراءة في {minutes} دقيقة',
    undo: 'تراجع', redo: 'إعادة',
    linkPrompt: 'الرابط (اتركه فارغاً لإزالته):',
    imagePrompt: 'رابط الصورة (ارفعها من «الوسائط» ثم الصق رابطها هنا):',
    altPrompt: 'وصف الصورة (يقرؤه قارئ الشاشة):',
  },
  en: {
    toolbar: 'Formatting tools',
    loading: 'Loading the editor…',
    bold: 'Bold', boldShort: 'B',
    italic: 'Italic', italicShort: 'I',
    underline: 'Underline', underlineShort: 'U',
    h2: 'Heading', h2Short: 'H2',
    h3: 'Subheading', h3Short: 'H3',
    bullets: 'Bulleted list', bulletsShort: '• List',
    numbers: 'Numbered list', numbersShort: '1. List',
    quote: 'Quotation',
    link: 'Add or edit a link', linkShort: 'Link',
    image: 'Insert an image', imageShort: 'Image',
    rule: 'Horizontal rule',
    scholarlyAssist: 'Scholarly punctuation & typography', scholarlyAssistShort: '« » Clean',
    scholarlyQuotes: 'Scholarly quotes « »', scholarlyQuotesShort: '« »',
    footnote: 'Insert footnote [1]', footnoteShort: '[1]',
    translateContent: 'Translate content automatically', translateContentShort: '🌐 Translate',
    translateConfirm: 'Do you want to translate the current content automatically? The current text will be replaced with a draft translation for review.',
    translateSuccess: 'Draft translation generated successfully for review.',
    translateUnavailable: 'Automatic translation service is not enabled on this server.',
    normalizerSuccess: 'Scholarly punctuation normalized successfully.',
    fullscreen: 'Fullscreen / Focus mode', fullscreenExit: 'Exit fullscreen mode',
    wordCount: '{words} words',
    charCount: '{chars} chars',
    readingTime: '{minutes} min read',
    undo: 'Undo', redo: 'Redo',
    linkPrompt: 'Link URL (leave empty to remove the link):',
    imagePrompt: 'Image URL (upload it under "Media" first, then paste its URL here):',
    altPrompt: 'Image description (read aloud by screen readers):',
  },
} as const;

const DASHBOARD = {
  ar: {
    greeting: 'أهلاً، {name}',
    roleAdmin: 'مدير النظام', roleEditor: 'محرر', roleReviewer: 'مراجع ترجمة',
    waiting0: 'لا شيء ينتظرك من الزوار الآن.', waiting1: 'ينتظرك أمر واحد من الزوار.', waiting2: 'ينتظرك أمران من الزوار.', waitingFew: 'ينتظرك {n} أمور من الزوار.', waitingMany: 'ينتظرك {n} أمرًا من الزوار.', waitingOther: 'ينتظرك {n} أمر من الزوار.',
    upkeep: 'ترتيب المحتوى',
    qReviews: 'مراجعات القرّاء', qMessages: 'رسائل الزوار', qOrders: 'طلبات الكتب', qPledges: 'نوايا التبرع', qVolunteers: 'طلبات التطوع', qReceipts: 'سندات الدفع', qTranslation: 'بلاغات الترجمة',
    leadReviewer: 'دورك: مراجعة الترجمة — تعدّل نصوص اللغات غير العربية فقط، والأصل العربي للقراءة.',
    attention: 'ما يحتاج انتباهك',
    sections: 'أقسام المحتوى',
    sectionAdd: 'إضافة {label}',
    sectionDrafts: 'مسودات: {n}',
    sectionLast: 'آخر إضافة {when}',
    sectionNone: 'لا شيء منشور بعد',
    manage: 'إدارة الموقع',
    settings: 'إعدادات الموقع',
    tools: 'أدوات مساعدة',
    allClear: 'كل شيء على ما يرام: لا شيء معلّق الآن.',
    pendingReviews: 'مراجعات قرّاء بانتظار الموافقة', pendingReviewsHint: 'لا تظهر للعموم قبل الموافقة',
    newOrders: 'طلبات كتب جديدة', newPledges: 'نوايا تبرع جديدة', newVolunteers: 'طلبات تطوع جديدة', newRequestsHint: 'تنتظر تواصل الفريق مع صاحبها',
    newReceipts: 'سندات دفع جديدة', newReceiptsHint: 'تحقق من وصول المبلغ ثم حدّث حالة الطلب',
    newMessages: 'رسائل جديدة من الزوار', newMessagesHint: 'تواصل، طلبات كتب، بلاغات ترجمة',
    translationIssues: 'بلاغات عن أخطاء الترجمة', translationIssuesHint: 'صحّحها في العنصر نفسه، باللغة المعنية',
    uncategorised: 'مقالات منشورة بلا تصنيف', uncategorisedHint: 'التصنيف يُظهرها في صفحات المواضيع',
    latestEvent: 'آخر فعالية منشورة', latestEventHint: 'أضيفوا فعاليات المركز الأحدث ليبقى الموقع حيّاً',
    noEvent: 'لا توجد فعالية منشورة بعد',
    published: 'منشور', archived: 'مؤرشف', draft: 'مسودة',
    newWindow: '(تُفتح في نافذة جديدة)',
    quickActions: 'إنشاء جديد',
    scholarlyAssistTitle: 'أداة التدقيق والضبط التراثي السريع',
    scholarlyAssistDesc: 'ألصق أي نص أو عنوان لتدقيق علامات الترقيم والأقواس التراثية « » تلقائياً قبل النشر.',
    scholarlyAssistPlaceholder: 'ألصق النص هنا للتدقيق...',
    scholarlyAssistBtn: 'تدقيق وضبط النص',
    scholarlyAssistCopied: 'تم النسخ إلى الحافظة بنجاح!',
    recent: 'آخر التعديلات',
    recentEmpty: 'لم يُعدَّل شيء بعد.',
    untitled: '(بلا عنوان)',
    quick: 'اختصارات',
    viewSite: 'عرض الموقع',
    guide: 'دليل المحرر',
    profile: 'حسابي وكلمة المرور',
    backups: 'النسخ الاحتياطي',
    centerReview: 'بانتظار مراجعة المركز',
    activity: 'النشر في آخر 12 شهراً',
    activityHint: 'المواد المنشورة شهرياً حسب تاريخ نشرها.',
    centerReviewLead: 'ما يراجعه المركز أو يزوّدنا به قبل الإطلاق الكامل أو بعده بقليل.',
    users: 'المستخدمون والأدوار',
    translation: 'الترجمة الآلية اليوم',
    translationUsed: '{used} من {limit} حرف',
    translationNone: 'لم تُستخدم الترجمة الآلية اليوم.',
  },
  en: {
    greeting: 'Welcome, {name}',
    roleAdmin: 'Administrator', roleEditor: 'Editor', roleReviewer: 'Translation reviewer',
    waiting0: 'Nothing from visitors is waiting for you.', waiting1: 'One item from visitors is waiting for you.', waiting2: 'Two items from visitors are waiting for you.', waitingFew: '{n} items from visitors are waiting for you.', waitingMany: '{n} items from visitors are waiting for you.', waitingOther: '{n} items from visitors are waiting for you.',
    upkeep: 'Content upkeep',
    qReviews: 'reader reviews', qMessages: 'visitor messages', qOrders: 'book orders', qPledges: 'donation pledges', qVolunteers: 'volunteer applications', qReceipts: 'payment receipts', qTranslation: 'translation reports',
    leadReviewer: 'Your role: translation review — you edit non-Arabic text only; the Arabic original is read-only.',
    attention: 'Needs your attention',
    sections: 'Content sections',
    sectionAdd: 'Add {label}',
    sectionDrafts: 'Drafts: {n}',
    sectionLast: 'Last added {when}',
    sectionNone: 'Nothing published yet',
    manage: 'Manage the site',
    settings: 'Site settings',
    tools: 'Tools',
    allClear: 'All clear: nothing is waiting right now.',
    pendingReviews: 'Reader reviews awaiting approval', pendingReviewsHint: 'Hidden from the public until approved',
    newOrders: 'New book orders', newPledges: 'New donation pledges', newVolunteers: 'New volunteer applications', newRequestsHint: 'Waiting for staff to contact the sender',
    newReceipts: 'New payment receipts', newReceiptsHint: 'Check the money arrived, then update the request',
    newMessages: 'New visitor messages', newMessagesHint: 'Contact, book requests, translation reports',
    translationIssues: 'Reported translation errors', translationIssuesHint: 'Fix them in the item itself, in that language',
    uncategorised: 'Published articles without a topic', uncategorisedHint: 'A topic makes them appear on topic pages',
    latestEvent: 'Latest published event', latestEventHint: 'Add the Center’s latest events to keep the site current',
    noEvent: 'No published event yet',
    published: 'Published', archived: 'Archived', draft: 'Draft',
    newWindow: '(opens in a new window)',
    quickActions: 'Create',
    scholarlyAssistTitle: 'Scholarly Arabic Quick Normalizer',
    scholarlyAssistDesc: 'Paste any headline or text to normalize punctuation and traditional brackets « » before publishing.',
    scholarlyAssistPlaceholder: 'Paste text here to normalize...',
    scholarlyAssistBtn: 'Normalize text',
    scholarlyAssistCopied: 'Copied to clipboard!',
    recent: 'Recently edited',
    recentEmpty: 'Nothing has been edited yet.',
    untitled: '(untitled)',
    quick: 'Shortcuts',
    viewSite: 'View the site',
    guide: 'Editor guide',
    profile: 'My account and password',
    backups: 'Backups',
    centerReview: 'Waiting for the Center’s review',
    activity: 'Publishing over the last 12 months',
    activityHint: 'Items published each month, by publication date.',
    centerReviewLead: 'What the Center reviews or sends us before, or soon after, the full launch.',
    users: 'Users and roles',
    translation: 'Machine translation today',
    translationUsed: '{used} of {limit} characters',
    translationNone: 'No machine translation used today.',
  },
} as const;

const HEADER = {
  ar: { switchTo: 'English', switchLabel: 'تبديل لغة الواجهة إلى الإنجليزية', viewSite: 'عرض الموقع', brand: 'مركز حضرموت', brandSub: 'لوحة التحكم' },
  en: { switchTo: 'العربية', switchLabel: 'Switch the interface to Arabic', viewSite: 'View site', brand: 'Hadhramout Center', brandSub: 'Admin' },
} as const;

/** The bar along the bottom of a phone's screen (src/admin/components/MobileDock.tsx). */
const DOCK = {
  ar: { label: 'التنقل السريع', home: 'الرئيسية', sections: 'الأقسام', create: 'إنشاء', inbox: 'الوارد', site: 'الموقع', sheet: 'ماذا تريد أن تنشئ؟', close: 'إغلاق', closeMenu: 'إغلاق القائمة', waiting: '{n} بانتظارك' },
  en: { label: 'Quick navigation', home: 'Home', sections: 'Sections', create: 'Create', inbox: 'Inbox', site: 'Site', sheet: 'What would you like to create?', close: 'Close', closeMenu: 'Close the menu', waiting: '{n} waiting' },
} as const;

const NOTIFY = {
  ar: {
    title: 'الإشعارات',
    bellNone: 'الإشعارات: لا جديد',
    bellSome: 'الإشعارات: {n} بانتظارك',
    inbox: 'الوارد',
    nothingNew: 'لا جديد الآن.',
    openAll: 'لوحة التحكم',
    browserOff: 'تنبيه المتصفح عند وصول جديد',
    browserOn: 'تنبيهات المتصفح مفعّلة',
    browserBlocked: 'المتصفح يمنع التنبيهات لهذا الموقع. اسمح بها من إعدادات الموقع في المتصفح (رمز القفل بجانب العنوان).',
    browserUnsupported: 'هذا المتصفح لا يدعم التنبيهات.',
    browserNote: 'تصل التنبيهات ما دامت لوحة التحكم مفتوحة في نافذة أو تبويب.',
    arrived: 'وصل جديد: {label}',
    arrivedBody: 'بانتظارك الآن: {n}',
    updated: 'آخر تحديث {time}',
    close: 'إغلاق',
  },
  en: {
    title: 'Notifications',
    bellNone: 'Notifications: nothing new',
    bellSome: 'Notifications: {n} waiting',
    inbox: 'Inbox',
    nothingNew: 'Nothing new right now.',
    openAll: 'Dashboard',
    browserOff: 'Alert me in the browser when something arrives',
    browserOn: 'Browser alerts are on',
    browserBlocked: 'The browser blocks alerts for this site. Allow them in the site settings (the lock icon beside the address).',
    browserUnsupported: 'This browser does not support alerts.',
    browserNote: 'Alerts arrive while the admin is open in a window or tab.',
    arrived: 'New: {label}',
    arrivedBody: 'Waiting now: {n}',
    updated: 'Updated {time}',
    close: 'Close',
  },
} as const;

export const editorStrings = (language?: string) => EDITOR[adminLang(language)];
export const notifyStrings = (language?: string) => NOTIFY[adminLang(language)];
export const dashboardStrings = (language?: string) => DASHBOARD[adminLang(language)];
export const dockStrings = (language?: string) => DOCK[adminLang(language)];
export const headerStrings = (language?: string) => HEADER[adminLang(language)];

/** «ينتظرك ٣ أمور»: Arabic agrees the noun with the number (one, two, few, many, other); English needs only one and other. */
export function waitingLine(language: string | undefined, n: number, format: (n: number) => string = String): string {
  const t = dashboardStrings(language);
  if (n === 0) return t.waiting0;
  const forms: Partial<Record<Intl.LDMLPluralRule, string>> = { one: t.waiting1, two: t.waiting2, few: t.waitingFew, many: t.waitingMany };
  return fill(forms[new Intl.PluralRules(adminLang(language)).select(n)] ?? t.waitingOther, { n: format(n) });
}

/** `{name}` placeholders, filled from `vars`. */
export const fill = (s: string, vars: Record<string, string | number>): string => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** Exposed for the parity test. */
export const ADMIN_STRING_TABLES = { EDITOR, DASHBOARD, HEADER, DOCK, NOTIFY } as const;

/**
 * Overrides of Payload's own interface strings (merged over @payloadcms/translations).
 * - "locale" is the *content* language picker in the header; Payload calls it «اللغة»/"Locale", the same word as the
 *   interface language in the account settings, which confused editors. It now says what it is.
 */
export const ADMIN_TRANSLATIONS = {
  // Payload's own Arabic misspells «إنشاء» (hamza under the alif) on every list's create button
  ar: { general: { locale: 'لغة المحتوى', locales: 'لغات المحتوى', createNew: 'إنشاء جديد' } },
  en: { general: { locale: 'Content language', locales: 'Content languages', createNew: 'Create New' } },
};
