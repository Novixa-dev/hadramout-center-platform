import type { CollectionConfig } from 'payload';
import { L, localizedText, isEditorOrAdmin, isAdmin } from './shared.ts';
import { normalizeAudioUpload } from '../lib/audio-upload.ts';

/** Sound as browsers name it and as Payload detects it from the bytes: an iPhone recording (.m4a) is `audio/x-m4a`, not `audio/mp4`. */
const AUDIO_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/ogg; codecs=opus', 'audio/wav', 'audio/x-wav', 'audio/flac', 'audio/webm'];

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: L('ملف وسائط', 'Media file'), plural: L('الوسائط', 'Media') },
  admin: { group: L('المحتوى', 'Content'), useAsTitle: 'filename' },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  hooks: {
    beforeOperation: [
      ({ args, operation, req }) => {
        if ((operation === 'create' || operation === 'update') && req.file) req.file = normalizeAudioUpload(req.file);
        return args;
      },
    ],
  },
  upload: {
    staticDir: process.env.MEDIA_DIR || './data/media',
    // Raster images, audio and PDF. `image/*` also admitted SVG, which can carry script and is served from this origin
    // (/api/media/file/…): an editor account could plant a file that acts with an administrator's session when opened (SEC-013).
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'application/pdf', ...AUDIO_TYPES],
    adminThumbnail: 'thumb',
    focalPoint: true,
    imageSizes: [
      { name: 'thumb', width: 320, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'card', width: 720, formatOptions: { format: 'webp', options: { quality: 78 } } },
      { name: 'large', width: 1400, formatOptions: { format: 'webp', options: { quality: 80 } } },
    ],
  },
  fields: [
    localizedText('alt', L('وصف الصورة (للقارئات الصوتية)', 'Alt text'), { admin: { description: L('وصف مختصر لمحتوى الصورة.', 'Short description of the image.') } }),
    { name: 'sourceUrl', type: 'text', index: true, admin: { readOnly: true, position: 'sidebar' }, label: L('المصدر الأصلي', 'Original source') },
  ],
};
