/**
 * Central configuration, brand metadata, and bilingual SEO keywords for docs.hadramout.center.
 */
export const DOCS_ORIGIN = 'https://docs.hadramout.center';
export const SITE_ORIGIN = 'https://hadramout.center';
export const BRAND_COLOR = '#174438';
export const ACCENT_COLOR = '#c8a45d';

export const LANGS = {
  ar: {
    dir: 'rtl',
    locale: 'ar_YE',
    name: 'العربية',
    other: 'en',
    org: 'مركز حضرموت للدراسات التاريخية والتوثيق والنشر',
    shortOrg: 'مركز حضرموت',
    book: 'كتاب منصة مركز حضرموت',
    short: 'كتاب المنصة',
    tagline:
      'المرجع الرسمي الشامل لمنصة مركز حضرموت للدراسات التاريخية والتوثيق والنشر: الأقسام، ميزات القارئ والباحث، لوحة التحكم، التشغيل، الأمان والـSEO.',
    keywords: [
      'مركز حضرموت للدراسات التاريخية والتوثيق والنشر',
      'دليل منصة مركز حضرموت',
      'كتاب المنصة',
      'أرشيف حضرموت الرقمي',
      'المكلا',
      'اليمن',
      'لوحة التحكم',
      'توثيق المنصة',
      'نوڤيكسا',
    ],
    search: 'ابحث في الكتاب',
    noResults: 'لا نتائج',
    chapters: 'الفصول',
    chapter: 'الفصل',
    onPage: 'في هذا الفصل',
    prev: 'السابق',
    next: 'التالي',
    full: 'الكتاب كاملاً',
    pdf: 'تنزيل PDF',
    theme: 'تبديل الوضع',
    menu: 'القائمة',
    skip: 'تخطي إلى المحتوى',
    home: 'الرئيسية',
    site: 'زيارة المنصة',
    updated: 'آخر تحديث',
    by: 'إعداد نوڤيكسا لمركز حضرموت',
    start: 'ابدأ القراءة',
    results: 'نتيجة',
    minRead: (m) => `${m} ${m === 1 ? 'دقيقة قراءة' : m === 2 ? 'دقيقتان قراءة' : m <= 10 ? 'دقائق قراءة' : 'دقيقة قراءة'}`,
    copied: 'تم نسخ رابط القسم',
  },
  en: {
    dir: 'ltr',
    locale: 'en_US',
    name: 'English',
    other: 'ar',
    org: 'Hadhramout Center for Historical Studies, Documentation and Publishing',
    shortOrg: 'Hadhramout Center',
    book: 'The Hadhramout Center Platform Book',
    short: 'Platform Book',
    tagline:
      'The official reference to the Hadhramout Center for Historical Studies, Documentation and Publishing platform: sections, reader tools, dashboard, operations, security and SEO.',
    keywords: [
      'Hadhramout Center for Historical Studies',
      'Hadhramout Center Platform Book',
      'digital archive Yemen',
      'Mukalla historical studies',
      'platform documentation',
      'Payload CMS guide',
      'Novixa',
    ],
    search: 'Search the book',
    noResults: 'No results',
    chapters: 'Chapters',
    chapter: 'Chapter',
    onPage: 'In this chapter',
    prev: 'Previous',
    next: 'Next',
    full: 'Full book',
    pdf: 'Download PDF',
    theme: 'Toggle theme',
    menu: 'Menu',
    skip: 'Skip to content',
    home: 'Home',
    site: 'Visit the platform',
    updated: 'Last updated',
    by: 'Prepared by Novixa for the Hadhramout Center',
    start: 'Start reading',
    results: 'results',
    minRead: (m) => `${m} min read`,
    copied: 'Section link copied',
  },
};

export const CHAPTER_KEYWORDS = {
  introduction: {
    ar: ['مقدمة المنصة', 'أهداف مركز حضرموت', 'الأرشيف الرقمي الحضرمي'],
    en: ['platform introduction', 'digital archive overview', 'Hadhramout Center'],
  },
  sections: {
    ar: ['أقسام المنصة', 'المقالات والدراسات', 'إصدارات الكتب', 'مجلة حضرموت الثقافية'],
    en: ['platform sections', 'scholarly articles', 'books', 'cultural magazine'],
  },
  'reader-features': {
    ar: ['البحث الفوري', 'الاستشهاد المرجعي', 'الترجمة التلقائية', 'إمكانية الوصول'],
    en: ['full-text search', 'academic citations', 'multilingual reading', 'accessibility'],
  },
  services: {
    ar: ['المتجر', 'التبرعات', 'التطوع', 'المساهمات البحثية', 'حسابات القراء'],
    en: ['book store', 'donations', 'volunteering', 'research submissions'],
  },
  dashboard: {
    ar: ['لوحة التحكم', 'إدارة المحتوى', 'الصلاحيات والأدوار', 'النشر والجدولة'],
    en: ['admin dashboard', 'content management', 'roles and permissions', 'publishing'],
  },
  promotions: {
    ar: ['الإعلانات الترويجية', 'الحملات', 'الاستهداف', 'الإحصاءات'],
    en: ['promotions', 'campaigns', 'targeting', 'analytics'],
  },
  'content-data': {
    ar: ['نموذج المحتوى', 'الترحيل من الموقع القديم', 'الروابط القديمة', 'الوسائط'],
    en: ['content model', 'legacy migration', 'redirects', 'media storage'],
  },
  operations: {
    ar: ['التشغيل والاستضافة', 'Docker', 'النسخ الاحتياطي', 'النشر التلقائي'],
    en: ['operations', 'Docker hosting', 'backups', 'CI/CD deployment'],
  },
  'security-seo': {
    ar: ['الأمان السيبراني', 'الخصوصية', 'تحسين محركات البحث SEO', 'خريطة الموقع'],
    en: ['security', 'privacy', 'SEO', 'sitemap', 'Open Graph'],
  },
  'rules-support': {
    ar: ['قواعد العمل', 'الدعم الفني', 'ما بعد الإطلاق', 'مسرد المصطلحات'],
    en: ['working rules', 'technical support', 'post-launch', 'glossary'],
  },
};
