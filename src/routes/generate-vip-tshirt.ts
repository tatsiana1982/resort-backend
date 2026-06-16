import { Hono } from 'hono';
import type { Env } from '../models/types';
import { validateUpload } from '../middleware/upload';
import { generateResortTshirtImage } from '../services/ai-image';
import { storeGeneratedImage } from '../services/storage';

export const generateVipTshirtRoute = new Hono<{ Bindings: Env }>();

generateVipTshirtRoute.post('/', async (c) => {
  try {
    const formData = await c.req.formData();
    const upload = await validateUpload(formData);
    const sessionId = (formData.get('sessionId') as string) || undefined;

    const imageBuffer = await generateResortTshirtImage(c.env, {
      photoBuffer: upload.buffer,
    });

    const id = crypto.randomUUID();
    const stored = await storeGeneratedImage(c.env, {
      id,
      sessionId,
      scene: 'vip-tshirt',
      format: 'jpg',
      buffer: imageBuffer,
    });

    const baseUrl = new URL(c.req.url).origin;
    return c.json({
      id: stored.id,
      url: stored.isDataUrl ? stored.url : `${baseUrl}${stored.url}`,
      downloadUrl: stored.isDataUrl ? stored.downloadUrl : `${baseUrl}${stored.downloadUrl}`,
      format: 'jpg',
    });
  } catch (err) {
    console.error('generate-vip-tshirt error:', err);
    const message = err instanceof Error ? err.message : 'Image generation failed, please try again';
    const status = message.includes('Invalid') || message.includes('Missing') ? 400 : 502;
    return c.json({ error: message }, status);
  }
});
