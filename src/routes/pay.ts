import { Hono } from 'hono';
import type { Env, PayRequest } from '../models/types';
import { VIP_ITEMS } from '../models/types';
import { createPayPalOrder, verifyPayPalWebhook, extractPurchaseIdFromWebhook, type PayPalWebhookEvent } from '../services/paypal';

export const payRoute = new Hono<{ Bindings: Env }>();

payRoute.post('/', async (c) => {
  const { itemId, sessionId } = (await c.req.json()) as PayRequest;
  const item = VIP_ITEMS.find((v) => v.id === itemId);
  if (!item) return c.json({ error: 'Invalid VIP item' }, 400);

  const purchaseId = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO purchases (id, session_id, item_id, item_name, price, category, status)
     VALUES (?, ?, ?, ?, ?, ?, 'pending')`
  ).bind(purchaseId, sessionId, item.id, item.name, item.price, item.category).run();

  const { orderId, mock } = await createPayPalOrder(c.env, item, purchaseId);
  await c.env.DB.prepare('UPDATE purchases SET paypal_order_id = ? WHERE id = ?').bind(orderId, purchaseId).run();

  return c.json({ orderId, purchaseId, mock, amount: item.price });
});

export const payWebhookRoute = new Hono<{ Bindings: Env }>();

payWebhookRoute.post('/', async (c) => {
  const body = await c.req.text();
  const valid = await verifyPayPalWebhook(c.env, c.req.raw.headers, body);
  if (!valid) return c.json({ error: 'Invalid webhook' }, 401);

  const event = JSON.parse(body) as PayPalWebhookEvent;
  if (event.event_type === 'CHECKOUT.ORDER.APPROVED' || event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
    const purchaseId = extractPurchaseIdFromWebhook(event);
    if (purchaseId) {
      await c.env.DB.prepare("UPDATE purchases SET status = 'completed' WHERE id = ? OR paypal_order_id = ?")
        .bind(purchaseId, purchaseId).run();
    }
  }
  return c.json({ received: true });
});
