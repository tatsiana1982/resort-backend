import type { Env, ImageFormat, StoredImage } from '../models/types';

function mimeForFormat(format: ImageFormat): string {
  if (format === 'png') return 'image/png';
  if (format === 'webp') return 'image/webp';
  return 'image/jpeg';
}

function extensionForFormat(format: ImageFormat): string {
  return format === 'jpg' ? 'jpeg' : format;
}

async function bufferToBase64(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function resolveSessionId(env: Env, sessionId?: string): Promise<string | null> {
  if (!sessionId) return null;
  const row = await env.DB.prepare('SELECT id FROM sessions WHERE id = ?').bind(sessionId).first();
  return row ? sessionId : null;
}

async function saveToD1(
  env: Env,
  id: string,
  sessionId: string | undefined,
  scene: string,
  format: ImageFormat,
  buffer: ArrayBuffer
): Promise<StoredImage> {
  const mimeType = mimeForFormat(format);
  const dataBase64 = await bufferToBase64(buffer);
  const resolvedSessionId = await resolveSessionId(env, sessionId);

  await env.DB.prepare(
    `INSERT INTO generated_images (id, session_id, scene, format, data_base64, mime_type)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(id, resolvedSessionId, scene, format, dataBase64, mimeType)
    .run();

  const dataUrl = `data:${mimeType};base64,${dataBase64}`;
  return {
    id,
    url: dataUrl,
    downloadUrl: dataUrl,
    isDataUrl: true,
  };
}

export async function storeGeneratedImage(
  env: Env,
  options: {
    id: string;
    sessionId?: string;
    scene: string;
    format: ImageFormat;
    buffer: ArrayBuffer;
  }
): Promise<StoredImage> {
  const { id, sessionId, scene, format, buffer } = options;
  const mimeType = mimeForFormat(format);
  const resolvedSessionId = await resolveSessionId(env, sessionId);
  const storageKey = `generated/${resolvedSessionId ?? 'anonymous'}/${id}.${extensionForFormat(format)}`;

  // Low-traffic mode: store in D1 when R2 is not configured
  if (!env.IMAGES) {
    return saveToD1(env, id, sessionId, scene, format, buffer);
  }

  try {
    await env.IMAGES.put(storageKey, buffer, {
      httpMetadata: { contentType: mimeType },
      customMetadata: { scene, sessionId: resolvedSessionId ?? '', format },
    });

    await env.DB.prepare(
      `INSERT INTO generated_images (id, session_id, scene, format, storage_key, mime_type)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, resolvedSessionId, scene, format, storageKey, mimeType)
      .run();

    const url = `/api/images/${id}`;
    return {
      id,
      url,
      downloadUrl: url,
      storageKey,
      isDataUrl: false,
    };
  } catch {
    return saveToD1(env, id, sessionId, scene, format, buffer);
  }
}

export async function getStoredImage(env: Env, id: string): Promise<Response | null> {
  const row = await env.DB.prepare(
    'SELECT storage_key, data_base64, mime_type, format FROM generated_images WHERE id = ?'
  )
    .bind(id)
    .first<{ storage_key: string | null; data_base64: string | null; mime_type: string; format: string }>();

  if (!row) return null;

  if (row.storage_key && env.IMAGES) {
    try {
      const object = await env.IMAGES.get(row.storage_key);
      if (object) {
        const headers = new Headers();
        headers.set('Content-Type', row.mime_type);
        headers.set('Cache-Control', 'public, max-age=31536000');
        headers.set('Content-Disposition', `inline; filename="${id}.${row.format}"`);
        return new Response(object.body, { headers });
      }
    } catch {
      // fall through to base64
    }
  }

  if (row.data_base64) {
    const binary = Uint8Array.from(atob(row.data_base64), (c) => c.charCodeAt(0));
    const headers = new Headers();
    headers.set('Content-Type', row.mime_type);
    headers.set('Cache-Control', 'public, max-age=31536000');
    return new Response(binary, { headers });
  }

  return null;
}
