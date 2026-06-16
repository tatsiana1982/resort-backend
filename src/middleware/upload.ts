import { ALLOWED_MIME_TYPES, MAX_UPLOAD_BYTES, ValidatedUpload } from '../models/types';

const MAGIC: Record<string, number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]],
};

function matchesMagic(bytes: Uint8Array, mime: string): boolean {
  const patterns = MAGIC[mime];
  if (!patterns) return false;
  return patterns.some((p) => p.every((b, i) => bytes[i] === b));
}

export async function validateUpload(formData: FormData): Promise<ValidatedUpload> {
  const file = formData.get('photo');
  if (!(file instanceof File)) throw new Error('Missing photo file');
  if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
    throw new Error('Invalid file type. Use JPEG, PNG, or WebP.');
  }
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('File too large. Max 5MB.');
  const buffer = await file.arrayBuffer();
  if (!matchesMagic(new Uint8Array(buffer), file.type)) throw new Error('File content does not match type.');
  return { file, buffer, mimeType: file.type, size: file.size };
}

export function sanitizeText(input: string, maxLen = 200): string {
  return input.replace(/[<>"'&]/g, '').trim().slice(0, maxLen);
}
