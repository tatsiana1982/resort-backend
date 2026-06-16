import { Hono } from 'hono';
import type { Env, ImageFormat } from '../models/types';
import { validateUpload } from '../middleware/upload';
import { generateResortImage } from '../services/ai-image';
import { storeGeneratedImage } from '../services/storage';

export const generateImageRoute = new Hono<{ Bindings: Env }>();

generateImageRoute.post('/', async (c) => {
  const formData = await c.req.formData();
  const upload = await validateUpload(formData);
  const scene = (formData.get('scene') as string) || 'resort-hub';
  const format = ((formData.get('format') as string) || 'jpg') as ImageFormat;
  const sessionId = (formData.get('sessionId') as string) || undefined;

  const imageBuffer = await generateResortImage(c.env, {
    photoBuffer: upload.buffer,
    scene,
  });

  const id = crypto.randomUUID();
  const stored = await storeGeneratedImage(c.env, {
    id,
    sessionId,
    scene,
    format: format === 'png' ? 'png' : 'jpg',
    buffer: imageBuffer,
  });

  const baseUrl = new URL(c.req.url).origin;
  return c.json({
    id: stored.id,
    url: stored.isDataUrl ? stored.url : `${baseUrl}${stored.url}`,
    downloadUrl: stored.isDataUrl ? stored.downloadUrl : `${baseUrl}${stored.downloadUrl}`,
    format: format === 'png' ? 'png' : 'jpg',
    scene,
  });
});
