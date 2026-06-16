import { Hono } from 'hono';
import type { Env } from '../models/types';
import { getStoredImage } from '../services/storage';

export const imagesRoute = new Hono<{ Bindings: Env }>();

imagesRoute.get('/:id', async (c) => {
  const id = c.req.param('id');
  const response = await getStoredImage(c.env, id);
  if (!response) return c.json({ error: 'Image not found' }, 404);
  return response;
});
