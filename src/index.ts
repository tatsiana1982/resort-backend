import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './models/types';
import { generateImageRoute } from './routes/generate-image';
import { generateVipTransferRoute } from './routes/generate-vip-transfer';
import { generateVipTshirtRoute } from './routes/generate-vip-tshirt';
import { butlerRoute } from './routes/butler';
import { payRoute, payWebhookRoute } from './routes/pay';
import { roomsRoute } from './routes/rooms';
import { servicesRoute } from './routes/services';
import { checkoutRoute } from './routes/checkout';
import { sendLetterRoute } from './routes/send-letter';
import { imagesRoute } from './routes/images';

const app = new Hono<{ Bindings: Env }>();

app.use('*', cors({
  origin: (origin, c) => {
    const allowed = c.env.FRONTEND_URL || 'http://localhost:3000';
    if (!origin || origin === allowed || origin.startsWith('http://localhost')) return origin;
    return allowed;
  },
  allowMethods: ['GET', 'POST', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

app.get('/api/health', (c) => c.json({ status: 'ok', service: 'resort-backend' }));

app.route('/api/generate-image', generateImageRoute);
app.route('/api/generate-vip-transfer', generateVipTransferRoute);
app.route('/api/generate-vip-tshirt', generateVipTshirtRoute);
app.route('/api/butler', butlerRoute);
app.route('/api/pay', payRoute);
app.route('/api/pay/webhook', payWebhookRoute);
app.route('/api/rooms', roomsRoute);
app.route('/api/services', servicesRoute);
app.route('/api/checkout', checkoutRoute);
app.route('/api/send-letter', sendLetterRoute);
app.route('/api/images', imagesRoute);

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err.message || 'Internal server error' }, 500);
});

export default app;
