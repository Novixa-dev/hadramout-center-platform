/**
 * Multilingual SEO keyword builder for every public route.
 * Combines page-specific tags/section with localized section and core Center keywords,
 * deduplicated and bounded so <meta name="keywords"> stays clean and relevant.
 */

const CORE_AR = [
  'مركز حضرموت للدراسات التاريخية والتوثيق والنشر',
  'تاريخ حضرموت',
  'التوثيق والنشر',
  'الأرشيف الرقمي الحضرمي',
  'المكلا',
  'اليمن',
  'دراسات تاريخية',
];

const CORE_EN = [
  'Hadhramout Center for Historical Studies',
  'Hadhramout history',
  'Mukalla',
  'Yemen digital archive',
  'historical studies and documentation',
  'Arabian Peninsula heritage',
];

const SECTION_KEYWORDS: Record<string, { ar: string[]; en: string[] }> = {
  news: { ar: ['أخبار المركز', 'أخبار ثقافية', 'فعاليات حضرموت'], en: ['center news', 'cultural news', 'Hadhramout updates'] },
  articles: { ar: ['مقالات ودراسات', 'أبحاث تاريخية', 'دراسات محكّمة'], en: ['scholarly articles', 'historical research', 'academic studies'] },
  books: { ar: ['إصدارات الكتب', 'مكتبة حضرموت', 'كتب تاريخية'], en: ['historical books', 'Hadhramout publications', 'digital library'] },
  magazines: { ar: ['مجلة حضرموت الثقافية', 'دوريات علمية', 'إصدارات المجلة'], en: ['Hadhramout Cultural Magazine', 'academic journal', 'magazine issues'] },
  events: { ar: ['المؤتمرات والندوات', 'فعاليات علمية', 'ندوات تاريخية'], en: ['conferences', 'seminars', 'academic events'] },
  forum: { ar: ['منتدى عميد الوفاء الثقافي', 'أمسيات ثقافية'], en: ['cultural forum', 'literary salons'] },
  videos: { ar: ['المرئيات', 'محاضرات مرئية', 'توثيق مرئي'], en: ['videos', 'recorded lectures', 'historical documentaries'] },
  authors: { ar: ['الكتّاب والباحثون', 'مؤرخو حضرموت'], en: ['authors', 'historians', 'researchers'] },
  timeline: { ar: ['خط حضرموت الزمني', 'التسلسل التاريخي'], en: ['Hadhramout timeline', 'historical chronology'] },
  topics: { ar: ['المواضيع والتصنيفات', 'فهرس الأرشيف'], en: ['topics', 'archive index', 'historical themes'] },
  about: { ar: ['عن مركز حضرموت', 'الرؤية والرسالة'], en: ['about Hadhramout Center', 'mission and vision'] },
  store: { ar: ['متجر الإصدارات', 'طلب الكتب'], en: ['book store', 'order publications'] },
  podcast: { ar: ['بودكاست حضرموت', 'صوتيات تاريخية'], en: ['Hadhramout podcast', 'historical audio'] },
  audio: { ar: ['الصوتيات', 'تسجيلات تاريخية'], en: ['audio archive', 'historical recordings'] },
  encyclopedia: { ar: ['موسوعة حضرموت', 'معارف تاريخية'], en: ['Hadhramout encyclopedia', 'historical reference'] },
};

export function buildSeoKeywords({
  lang,
  path,
  section,
  tags,
}: {
  lang: string;
  path: string;
  section?: string | null;
  tags?: string[];
}): string[] {
  const bucket: 'ar' | 'en' = lang === 'ar' ? 'ar' : 'en';
  const seg = path.replace(/^\/+/, '').split('/')[0] ?? '';
  const sectionTerms = SECTION_KEYWORDS[seg]?.[bucket] ?? [];
  const core = bucket === 'ar' ? CORE_AR : CORE_EN;
  const raw = [...(tags ?? []), ...(section ? [section] : []), ...sectionTerms, ...core];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 16) break;
  }
  return out;
}
