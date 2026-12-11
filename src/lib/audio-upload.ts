/**
 * A sound recording saved as «.mpeg» or «.mpg» (WhatsApp and many phone recorders write MP3 sound under that name). Browsers call the
 * name "video/mpeg", so it was refused as a video (the Center's meeting, 2026-11-28). The bytes decide: MP3 sound is accepted
 * under its proper name and type, a real MPEG film is left alone (and refused by the collection's list of types).
 */
export interface UploadedFile {
  name: string;
  mimetype: string;
  data?: Buffer;
}

/** MP3: an ID3 tag, or an MPEG audio frame header (eleven set bits, then a valid version, layer and bitrate). */
export function isMpegAudio(b: Uint8Array): boolean {
  if (b.length < 4) return false;
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) return true;
  const [b0, b1, b2] = [b[0] as number, b[1] as number, b[2] as number];
  return b0 === 0xff && (b1 & 0xe0) === 0xe0 && ((b1 >> 3) & 3) !== 1 && ((b1 >> 1) & 3) !== 0 && b2 >> 4 !== 15 && ((b2 >> 2) & 3) !== 3;
}

export function normalizeAudioUpload<T extends UploadedFile>(file: T): T {
  if (!/\.(mpeg|mpg|mpga)$/i.test(file.name) || !file.data || !isMpegAudio(file.data)) return file;
  return { ...file, name: file.name.replace(/\.(mpeg|mpg|mpga)$/i, '.mp3'), mimetype: 'audio/mpeg' };
}
