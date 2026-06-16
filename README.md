# Azure Pearl Resort — Backend

Cloudflare Worker API with Hono, Workers AI, D1, and R2.

## Setup

```bash
npm install
npm run db:migrate
npm run dev
```

API runs at [http://localhost:8787](http://localhost:8787).

For AI features locally, use remote Workers AI:

```bash
npx wrangler dev --remote
```

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/rooms` | Room data |
| GET | `/api/services` | Service data |
| POST | `/api/generate-image` | AI image generation (multipart: photo, scene, format) |
| POST | `/api/butler/chat` | Butler AI chat |
| POST | `/api/pay` | Create PayPal order ($1 VIP) |
| POST | `/api/pay/webhook` | PayPal webhook |
| POST | `/api/checkout` | Checkout summary |
| POST | `/api/send-letter` | Farewell letter HTML |
| GET | `/api/images/:id` | Serve generated image |

## Secrets (production)

```bash
npx wrangler secret put PAYPAL_CLIENT_ID
npx wrangler secret put PAYPAL_CLIENT_SECRET
npx wrangler secret put PAYPAL_WEBHOOK_ID
```

## Deploy

```bash
npm run db:migrate:remote
npm run deploy
```

Update `FRONTEND_URL` in `wrangler.toml` to your Pages URL.
