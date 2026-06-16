import type { Env, VipItem } from '../models/types';

const SANDBOX_API = 'https://api-m.sandbox.paypal.com';
const LIVE_API = 'https://api-m.paypal.com';

interface PayPalTokenResponse {
  access_token: string;
}

interface PayPalOrderResponse {
  id: string;
  status: string;
  links?: { href: string; rel: string; method: string }[];
}

function getApiBase(env: Env): string {
  const useLive = env.PAYPAL_USE_LIVE === 'true';
  return useLive ? LIVE_API : SANDBOX_API;
}

function hasPayPalCredentials(env: Env): boolean {
  return Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
}

async function getAccessToken(env: Env): Promise<string> {
  const credentials = btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`);
  const res = await fetch(`${getApiBase(env)}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    throw new Error(`PayPal auth failed: ${res.status}`);
  }

  const data = (await res.json()) as PayPalTokenResponse;
  return data.access_token;
}

export async function createPayPalOrder(
  env: Env,
  item: VipItem,
  purchaseId: string
): Promise<{ orderId: string; mock: boolean }> {
  if (!hasPayPalCredentials(env)) {
    return { orderId: `MOCK-${purchaseId}`, mock: true };
  }

  const token = await getAccessToken(env);
  const res = await fetch(`${getApiBase(env)}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: purchaseId,
          description: `${item.emoji} ${item.name}`,
          amount: {
            currency_code: 'USD',
            value: item.price.toFixed(2),
          },
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal order creation failed: ${errText}`);
  }

  const order = (await res.json()) as PayPalOrderResponse;
  return { orderId: order.id, mock: false };
}

export async function verifyPayPalWebhook(
  env: Env,
  headers: Headers,
  body: string
): Promise<boolean> {
  if (!hasPayPalCredentials(env) || !env.PAYPAL_WEBHOOK_ID) {
    return true;
  }

  const token = await getAccessToken(env);
  const res = await fetch(`${getApiBase(env)}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      auth_algo: headers.get('paypal-auth-algo'),
      cert_url: headers.get('paypal-cert-url'),
      transmission_id: headers.get('paypal-transmission-id'),
      transmission_sig: headers.get('paypal-transmission-sig'),
      transmission_time: headers.get('paypal-transmission-time'),
      webhook_id: env.PAYPAL_WEBHOOK_ID,
      webhook_event: JSON.parse(body),
    }),
  });

  if (!res.ok) return false;
  const result = (await res.json()) as { verification_status?: string };
  return result.verification_status === 'SUCCESS';
}

export interface PayPalWebhookEvent {
  event_type: string;
  resource: {
    id?: string;
    supplementary_data?: { related_ids?: { order_id?: string } };
    purchase_units?: { reference_id?: string }[];
  };
}

export function extractPurchaseIdFromWebhook(event: PayPalWebhookEvent): string | null {
  const referenceId = event.resource.purchase_units?.[0]?.reference_id;
  if (referenceId) return referenceId;

  const orderId = event.resource.id ?? event.resource.supplementary_data?.related_ids?.order_id;
  return orderId ?? null;
}
