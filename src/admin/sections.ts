import type { IconName } from './icons.tsx';

/**
 * Every section of the admin, grouped by the work people come to do. One list for the sidebar's groups
 * (src/collections/admin-groups.ts), the dashboard's cards and the phone's «create» sheet, so they never disagree.
 * Pure data: the browser bundle uses it too.
 */
export type GroupKey = 'publishing' | 'media' | 'site' | 'requests' | 'translation' | 'admin';
type Label = { ar: string; en: string };

export const GROUPS: Record<GroupKey, Label> = {
  publishing: { ar: 'النشر العلمي', en: 'Publishing' },
  media: { ar: 'الأخبار والفعاليات', en: 'News and events' },
  site: { ar: 'صفحات الموقع', en: 'Site pages' },
  requests: { ar: 'الطلبات والتواصل', en: 'Requests and contact' },
  translation: { ar: 'الترجمة', en: 'Translation' },
  admin: { ar: 'الإدارة', en: 'Administration' },
};

export interface Section {
  slug: string;
  group: GroupKey;
  icon: IconName;
  /** the section's name on the dashboard */
  label: Label;
  /** one item, as on the buttons that create it; only sections staff add to by hand */
  one?: Label;
  /** the date that says when the section last had something new (dashboard cards) */
  date?: 'publishedAt' | 'eventDate';
}

/** In the order they appear, inside groups and among them. */
export const SECTIONS: readonly Section[] = [
  { slug: 'articles', group: 'publishing', icon: 'article', label: { ar: 'المقالات والدراسات', en: 'Articles & studies' }, one: { ar: 'مقال', en: 'Article' }, date: 'publishedAt' },
  { slug: 'books', group: 'publishing', icon: 'book', label: { ar: 'الكتب', en: 'Books' }, one: { ar: 'كتاب', en: 'Book' }, date: 'publishedAt' },
  { slug: 'magazines', group: 'publishing', icon: 'magazine', label: { ar: 'أعداد المجلة', en: 'Magazine issues' }, one: { ar: 'عدد مجلة', en: 'Issue' }, date: 'publishedAt' },
  { slug: 'encyclopedia', group: 'publishing', icon: 'language', label: { ar: 'الموسوعة الحضرمية', en: 'Encyclopedia' }, date: 'publishedAt' },
  { slug: 'news', group: 'media', icon: 'news', label: { ar: 'الأخبار', en: 'News' }, one: { ar: 'خبر', en: 'News item' }, date: 'publishedAt' },
  { slug: 'events', group: 'media', icon: 'calendar', label: { ar: 'المؤتمرات والندوات', en: 'Conferences & seminars' }, one: { ar: 'فعالية', en: 'Event' }, date: 'eventDate' },
  { slug: 'forum-events', group: 'media', icon: 'users', label: { ar: 'منتدى عميد الوفاء', en: 'Forum' }, one: { ar: 'لقاء منتدى', en: 'Forum meeting' }, date: 'eventDate' },
  { slug: 'announcements', group: 'media', icon: 'announcement', label: { ar: 'الإعلانات الرسمية', en: 'Announcements' }, one: { ar: 'إعلان', en: 'Announcement' }, date: 'publishedAt' },
  { slug: 'promotions', group: 'media', icon: 'sparkle', label: { ar: 'الإعلانات الترويجية', en: 'Promotions' }, one: { ar: 'إعلان ترويجي', en: 'Promotion' } },
  { slug: 'videos', group: 'media', icon: 'video', label: { ar: 'المرئيات', en: 'Videos' }, one: { ar: 'فيديو', en: 'Video' }, date: 'publishedAt' },
  { slug: 'audio', group: 'media', icon: 'audio', label: { ar: 'الصوتيات والبودكاست', en: 'Audio & podcasts' }, one: { ar: 'تسجيل صوتي', en: 'Recording' }, date: 'publishedAt' },
  { slug: 'pages', group: 'site', icon: 'page', label: { ar: 'الصفحات', en: 'Pages' }, one: { ar: 'صفحة', en: 'Page' } },
  { slug: 'media', group: 'site', icon: 'image', label: { ar: 'الوسائط والملفات', en: 'Media files' }, one: { ar: 'صورة أو ملف', en: 'Image or file' } },
  { slug: 'authors', group: 'site', icon: 'user', label: { ar: 'الكتّاب', en: 'Authors' } },
  { slug: 'categories', group: 'site', icon: 'tag', label: { ar: 'التصنيفات', en: 'Categories' } },
  { slug: 'timeline', group: 'site', icon: 'clock', label: { ar: 'الخط الزمني', en: 'Timeline' } },
  { slug: 'partners', group: 'site', icon: 'hand', label: { ar: 'شركاء النجاح', en: 'Partners' } },
  { slug: 'testimonials', group: 'site', icon: 'review', label: { ar: 'قالوا عن المركز', en: 'Testimonials' } },
  { slug: 'messages', group: 'requests', icon: 'message', label: { ar: 'الرسائل', en: 'Messages' } },
  { slug: 'orders', group: 'requests', icon: 'cart', label: { ar: 'طلبات المتجر', en: 'Store orders' } },
  { slug: 'receipts', group: 'requests', icon: 'receipt', label: { ar: 'سندات الدفع', en: 'Payment receipts' } },
  { slug: 'pledges', group: 'requests', icon: 'heart', label: { ar: 'نوايا التبرع', en: 'Donation pledges' } },
  { slug: 'volunteers', group: 'requests', icon: 'hand', label: { ar: 'طلبات التطوع', en: 'Volunteers' } },
  { slug: 'reviews', group: 'requests', icon: 'review', label: { ar: 'مراجعات القراء', en: 'Reader reviews' } },
  { slug: 'members', group: 'requests', icon: 'users', label: { ar: 'الأعضاء', en: 'Members' } },
  { slug: 'subscribers', group: 'requests', icon: 'bell', label: { ar: 'مشتركو النشرة', en: 'Newsletter subscribers' } },
  { slug: 'glossary', group: 'translation', icon: 'language', label: { ar: 'قاموس المصطلحات', en: 'Glossary' } },
  { slug: 'translation-usage', group: 'translation', icon: 'language', label: { ar: 'استهلاك الترجمة', en: 'Translation usage' } },
  { slug: 'users', group: 'admin', icon: 'users', label: { ar: 'المستخدمون والأدوار', en: 'Users and roles' } },
];

export const sectionBySlug = (slug: string): Section | undefined => SECTIONS.find((s) => s.slug === slug);

/** What staff create most, first to last: the dashboard's grid and the phone's sheet. */
export const CREATE_ORDER = ['news', 'articles', 'events', 'announcements', 'books', 'magazines', 'videos', 'audio'] as const;

/** Sections shown as cards: what the public reads, with how much there is and when it was last added to. */
export const CARD_SECTIONS: readonly Section[] = SECTIONS.filter((s) => s.group === 'publishing' || s.group === 'media');
