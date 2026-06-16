import { Hono } from 'hono';
import type { Env, SendLetterRequest } from '../models/types';
import { sanitizeText } from '../middleware/upload';

export const sendLetterRoute = new Hono<{ Bindings: Env }>();

sendLetterRoute.post('/', async (c) => {
  const body = (await c.req.json()) as SendLetterRequest;
  const guestName = sanitizeText(body.guestName || 'Distinguished Guest', 100);
  const roomName = sanitizeText(body.roomName || 'your suite', 100);
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const letterHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font-family:Georgia,serif;background:#060f1e;color:#f5f0e8;padding:40px;max-width:600px;margin:0 auto}
    .seal{color:#c9a84c;font-size:48px;text-align:center;margin-bottom:24px}
    h1{color:#c9a84c;font-size:24px} p{line-height:1.8;color:rgba(245,240,232,0.8)}
    .photo{max-width:200px;border-radius:12px;border:2px solid #c9a84c;margin:20px auto;display:block}
    .sig{color:#c9a84c;font-style:italic;margin-top:24px}
  </style></head><body>
    <div class="seal">◉</div>
    <p style="font-size:11px;letter-spacing:2px;opacity:0.5">${today.toUpperCase()}</p>
    <h1>Dear ${guestName},</h1>
    ${body.userPhoto ? `<img class="photo" src="${body.userPhoto}" alt="Guest" />` : ''}
    <p>It has been our greatest honour to welcome you to Azure Pearl Resort &amp; Spa.
    In your ${body.stayDuration} days with us, we hope you discovered not just a destination,
    but a sanctuary — a place where time slows and every moment is crafted for your soul.</p>
    <p>Your ${roomName} was yours alone — a private universe above the waters.
    The ocean whispers your name, and the palms bend in farewell.
    Until we see you again, carry the peace of Azure Pearl in your heart.</p>
    <p class="sig">With warmth and gratitude,<br/>The Azure Pearl Family</p>
  </body></html>`;

  return c.json({ letterHtml, guestName, date: today });
});
