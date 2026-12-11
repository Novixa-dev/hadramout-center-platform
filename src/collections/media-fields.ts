import type { CollectionBeforeChangeHook, Field, Where } from 'payload';
import { youtubeId } from '../lib/media-links.ts';
import { L } from './shared.ts';

/**
 * A YouTube video. Editors paste the link from the address bar, so any YouTube link is accepted and stored as its 11-character
 * id; anything else is refused with an explanation (a link saved as it was used to show an empty player).
 */
export const videoLinkField = (width?: string): Field => ({
  name: 'youtubeId',
  type: 'text',
  label: L('فيديو يوتيوب', 'YouTube video'),
  hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? (youtubeId(value) ?? value.trim()) : value)] },
  validate: (value: unknown, { req }: { req?: { i18n?: { language?: string } } }) =>
    value === undefined || value === null || value === '' || (typeof value === 'string' && youtubeId(value) !== null)
      ? true
      : req?.i18n?.language === 'en'
        ? 'This is not a YouTube video link. Copy the address of the video itself (not of a playlist or a channel).'
        : 'هذا ليس رابط فيديو على يوتيوب. انسخ رابط الفيديو نفسه (لا رابط قائمة تشغيل أو قناة).',
  admin: { width, description: L('ألصق رابط الفيديو من يوتيوب كما هو.', 'Paste the video’s YouTube link as it is.') },
});

/** The PDF of a book or an issue: upload it here, or link to it elsewhere. `pdf` is what the site reads; an upload fills it. */
export const pdfFields: Field[] = [
  {
    name: 'pdfFile',
    type: 'upload',
    relationTo: 'media',
    label: L('رفع ملف PDF', 'Upload the PDF'),
    filterOptions: (): Where => ({ mimeType: { equals: 'application/pdf' } }),
    admin: { description: L('ارفع الملف مباشرة من جهازك، حتى 100 ميغابايت.', 'Upload the file straight from your device, up to 100 MB.') },
  },
  {
    name: 'pdf',
    type: 'text',
    label: L('رابط ملف PDF', 'PDF link'),
    admin: { description: L('يُملأ وحده عند رفع ملف. استعمله فقط إن كان الملف منشوراً في موقع آخر.', 'Filled in by itself when a file is uploaded. Use it only for a file published elsewhere.') },
  },
];

const idOf = (v: unknown): number | string | null => (typeof v === 'number' || typeof v === 'string' ? v : v && typeof v === 'object' && 'id' in v ? (v as { id: number | string }).id : null);

/** Keeps `pdf` pointing at the uploaded file; taking the file away clears the link it had filled, never one typed by hand. */
export const syncPdfFile: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (!('pdfFile' in data)) return data;
  const next = idOf(data.pdfFile);
  const before = idOf((originalDoc as { pdfFile?: unknown } | undefined)?.pdfFile);
  const urlOf = async (id: number | string) => {
    const m = await req.payload.findByID({ collection: 'media', id, depth: 0, req, overrideAccess: true, disableErrors: true });
    return (m as { url?: string | null } | null)?.url ?? null;
  };
  if (next !== null) data.pdf = (await urlOf(next)) ?? data.pdf;
  else if (before !== null && data.pdf && data.pdf === (await urlOf(before))) data.pdf = null;
  return data;
};
