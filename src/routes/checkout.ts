import { Hono } from 'hono';
import type { CheckoutRequest, Env } from '../models/types';

export const checkoutRoute = new Hono<{ Bindings: Env }>();

checkoutRoute.post('/', async (c) => {
  const body = (await c.req.json()) as CheckoutRequest;
  const vipItems = body.purchasedItems.filter((i) => i.isVipSurprise);
  const vipTotal = vipItems.reduce((sum, i) => sum + i.price, 0);

  await c.env.DB.prepare(
    `INSERT INTO sessions (id, guest_name, room_id, stay_duration, check_in_date, data, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET guest_name=excluded.guest_name, room_id=excluded.room_id,
       stay_duration=excluded.stay_duration, data=excluded.data, updated_at=datetime('now')`
  ).bind(
    body.sessionId,
    body.guestName,
    body.roomId ?? null,
    body.stayDuration,
    body.checkInDate ?? null,
    JSON.stringify({ purchasedItems: body.purchasedItems, generatedImages: body.generatedImages ?? [] })
  ).run();

  return c.json({
    sessionId: body.sessionId,
    guestName: body.guestName,
    roomName: body.roomName,
    stayDuration: body.stayDuration,
    accommodationTotal: 0,
    experiencesTotal: 0,
    vipItems,
    vipTotal,
    grandTotal: vipTotal,
    isFreeStay: vipTotal === 0,
  });
});
