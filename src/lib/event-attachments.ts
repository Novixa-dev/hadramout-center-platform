import { localizeLegacyMedia } from './legacy-media.ts';

export type PaperLinkKind = 'pdf' | 'article' | 'external';

export interface ResolvedPaperLink {
  href: string;
  kind: PaperLinkKind;
}

export interface EventPaperLike {
  title: string;
  researcher: string;
  abstract?: string | null;
  fileUrl?: string | null;
  file?: { url?: string | null } | number | null;
}

export interface ProceedingsBookCandidate {
  id: number;
  title: string;
  pdf?: string | null;
}

/** Normalize Arabic text for reliable exact/title matching across diacritics, alef forms, and punctuation. */
export function normalizeArabicTitle(value: string): string {
  return value
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const ARTICLE_PATH_RE = /^\/(?:[a-z]{2}\/)?articles\/(\d+)\/?$/i;

/**
 * Resolves a research paper's attachment (uploaded PDF, direct PDF URL, internal published article link, or external URL).
 */
export function resolvePaperLink(paper: Pick<EventPaperLike, 'file' | 'fileUrl'>, locale: string): ResolvedPaperLink | null {
  const uploadedUrl = typeof paper.file === 'object' && paper.file?.url ? paper.file.url.trim() : '';
  if (uploadedUrl) {
    return { href: localizeLegacyMedia(uploadedUrl), kind: 'pdf' };
  }

  const raw = (paper.fileUrl ?? '').trim();
  if (!raw) return null;

  const artMatch = ARTICLE_PATH_RE.exec(raw);
  if (artMatch) {
    return { href: `/${locale}/articles/${artMatch[1]}`, kind: 'article' };
  }

  if (raw.startsWith('/api/media/file/') || raw.startsWith('/legacy-media/')) {
    return { href: raw, kind: 'pdf' };
  }

  if (/^https?:\/\//i.test(raw)) {
    const localized = localizeLegacyMedia(raw);
    const isPdf = /\.pdf(?:$|\?)/i.test(localized) || localized.startsWith('/legacy-media/');
    return { href: localized, kind: isPdf ? 'pdf' : 'external' };
  }

  return null;
}

const ORDINALS = ['الاول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'] as const;

/**
 * Finds a published proceedings book (with PDF) corresponding to a conference or seminar event.
 * Uses strict ordinal matching for numbered scientific conferences and high-specificity token overlap for seminars.
 */
export function findProceedingsBook(eventTitle: string, books: readonly ProceedingsBookCandidate[]): ProceedingsBookCandidate | null {
  const withPdf = books.filter((b) => typeof b.pdf === 'string' && b.pdf.trim().length > 0);
  if (!withPdf.length) return null;

  const evNorm = normalizeArabicTitle(eventTitle);

  // 1. Numbered scientific conferences: match the exact ordinal (الأول، الثاني، الثالث، الرابع...)
  if (evNorm.includes('المؤتمر') && evNorm.includes('العلمي')) {
    const evOrd = ORDINALS.find((o) => evNorm.includes(o));
    if (evOrd) {
      const hit = withPdf.find((b) => {
        const bn = normalizeArabicTitle(b.title);
        return bn.includes('المؤتمر') && bn.includes('العلمي') && bn.includes(evOrd);
      });
      if (hit) return hit;
    }
    return null;
  }

  // 2. Named seminars / symposia: require at least 3 distinctive shared tokens (>3 chars) excluding generic event words
  const STOP = new Set(['ندوه', 'علميه', 'الندوه', 'العلميه', 'حضرموت', 'تاريخ', 'تاريخيه', 'التاريخ', 'المركز', 'فعاليه', 'بعنوان', 'الاستاذ', 'الدكتور', 'معرض', 'مسابقه', 'حلقه', 'نقاش', 'حول', 'علي', 'الي', 'عن', 'في', 'من']);
  const tokensOf = (s: string) =>
    normalizeArabicTitle(s)
      .split(' ')
      .filter((w) => w.length >= 3 && !STOP.has(w));

  const evTokens = new Set(tokensOf(eventTitle));
  if (evTokens.size < 3) return null;

  let best: { book: ProceedingsBookCandidate; score: number } | null = null;
  for (const book of withPdf) {
    const bTokens = tokensOf(book.title);
    const overlap = bTokens.filter((w) => evTokens.has(w)).length;
    if (overlap >= 3 && (!best || overlap > best.score)) {
      best = { book, score: overlap };
    }
  }
  return best?.book ?? null;
}
