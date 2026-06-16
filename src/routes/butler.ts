import { Hono } from 'hono';

import type { ButlerChatMessage, ButlerChatRequest, Env } from '../models/types';

import { sanitizeText } from '../middleware/upload';

import { chatWithButler } from '../services/ai-butler';



const MAX_HISTORY_TURNS = 10;

const MAX_MESSAGE_LEN = 500;



function sanitizeHistory(raw: unknown): ButlerChatMessage[] {

  if (!Array.isArray(raw)) return [];

  return raw

    .slice(-MAX_HISTORY_TURNS)

    .map((item) => {

      if (typeof item !== 'object' || item === null) return null;

      const record = item as Record<string, unknown>;

      const role = record.role === 'assistant' ? 'assistant' : record.role === 'user' ? 'user' : null;

      const content = typeof record.content === 'string' ? sanitizeText(record.content, MAX_MESSAGE_LEN) : '';

      if (!role || !content) return null;

      return { role, content };

    })

    .filter((item): item is ButlerChatMessage => item !== null);

}



export const butlerRoute = new Hono<{ Bindings: Env }>();



butlerRoute.post('/chat', async (c) => {

  try {

    const body = (await c.req.json()) as ButlerChatRequest;

    const message = sanitizeText(body.message || '', MAX_MESSAGE_LEN);

    const req: ButlerChatRequest = {

      message: message === '__greeting__'

        ? (body.locale?.startsWith('ru') ? 'Поприветствуй гостя кратко.' : 'Greet the guest briefly.')

        : message,

      screen: sanitizeText(body.screen || 'resort-hub', 50),

      locale: sanitizeText(body.locale || 'en', 5),

      guestName: sanitizeText(body.guestName || 'Guest', 100),

      butlerGender: body.butlerGender === 'female' ? 'female' : 'male',

      history: sanitizeHistory(body.history),

    };



    const reply = await chatWithButler(c.env, req);

    return c.json({ reply });

  } catch (err) {

    console.error('butler/chat error:', err);

    const message = err instanceof Error ? err.message : 'Butler chat failed, please try again';

    return c.json({ error: message }, 502);

  }

});

