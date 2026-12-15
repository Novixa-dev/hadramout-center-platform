import { loadConfig } from '../../config.ts';
import { STAGING_ROBOTS_HEADER, isProductionSite } from '../../lib/site-env.ts';

export const dynamic = 'force-dynamic';

/**
 * Machine-readable platform index for AI assistants and search agents (https://llmstxt.org).
 * Reads SITE_URL dynamically at request time so preview, staging, and production always advertise their own host.
 */
export function GET() {
  const base = loadConfig().siteUrl.replace(/\/$/, '');
  const body = [
    '# Hadhramout Center for Historical Studies, Documentation and Publishing',
    '# مركز حضرموت للدراسات التاريخية والتوثيق والنشر',
    '',
    '> Open-access bilingual digital archive and knowledge platform (Mukalla, Yemen): scholarly articles, historical books, Hadhramout Cultural Magazine, conferences, oral/audio heritage, timeline, and researcher services.',
    '',
    '## Key Endpoints',
    `- Arabic Home: ${base}/ar`,
    `- English Home: ${base}/en`,
    `- Sitemap XML: ${base}/sitemap.xml`,
    `- Arabic RSS Feed: ${base}/feeds/ar/all.xml`,
    `- English RSS Feed: ${base}/feeds/en/all.xml`,
    '- Official Platform Documentation: https://docs.hadramout.center/ar/',
    '',
    '## Core Archive Sections (Arabic / English)',
    `- News / الأخبار: ${base}/ar/news | ${base}/en/news`,
    `- Articles & Studies / المقالات والدراسات: ${base}/ar/articles | ${base}/en/articles`,
    `- Books / إصدارات الكتب: ${base}/ar/books | ${base}/en/books`,
    `- Hadhramout Cultural Magazine / مجلة حضرموت الثقافية: ${base}/ar/magazines | ${base}/en/magazines`,
    `- Conferences & Seminars / المؤتمرات والندوات: ${base}/ar/events | ${base}/en/events`,
    `- Cultural Forum / منتدى عميد الوفاء الثقافي: ${base}/ar/forum | ${base}/en/forum`,
    `- Videos / المرئيات: ${base}/ar/videos | ${base}/en/videos`,
    `- Historical Timeline / خط حضرموت الزمني: ${base}/ar/timeline | ${base}/en/timeline`,
    `- Authors / الكتّاب: ${base}/ar/authors`,
    `- Topics / المواضيع: ${base}/ar/topics`,
    `- About / عن المركز: ${base}/ar/about | ${base}/en/about`,
    `- Contact / تواصل معنا: ${base}/ar/contact | ${base}/en/contact`,
    '',
  ].join('\n');

  const headers: Record<string, string> = {
    'content-type': 'text/plain; charset=utf-8',
    'cache-control': 'public, max-age=3600, s-maxage=3600',
  };
  if (!isProductionSite()) headers['x-robots-tag'] = STAGING_ROBOTS_HEADER;
  return new Response(body, { headers });
}
