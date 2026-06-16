import { Hono } from 'hono';

import type { Env, TransferId } from '../models/types';

import { validateUpload } from '../middleware/upload';

import { generateVipTransferImage } from '../services/ai-image';

import { storeGeneratedImage } from '../services/storage';



const VALID_TRANSFERS = new Set<TransferId>(['luxury-car', 'speedboat']);



export const generateVipTransferRoute = new Hono<{ Bindings: Env }>();



generateVipTransferRoute.post('/', async (c) => {

  try {

    const formData = await c.req.formData();

    const upload = await validateUpload(formData);

    const transferRaw = (formData.get('transfer') as string) || 'luxury-car';

    const transferId = VALID_TRANSFERS.has(transferRaw as TransferId)

      ? (transferRaw as TransferId)

      : 'luxury-car';

    const sessionId = (formData.get('sessionId') as string) || undefined;



    const imageBuffer = await generateVipTransferImage(c.env, {

      photoBuffer: upload.buffer,

      transferId,

    });



    const id = crypto.randomUUID();

    const stored = await storeGeneratedImage(c.env, {

      id,

      sessionId,

      scene: `vip-transfer-${transferId}`,

      format: 'jpg',

      buffer: imageBuffer,

    });



    const baseUrl = new URL(c.req.url).origin;

    return c.json({

      id: stored.id,

      url: stored.isDataUrl ? stored.url : `${baseUrl}${stored.url}`,

      downloadUrl: stored.isDataUrl ? stored.downloadUrl : `${baseUrl}${stored.downloadUrl}`,

      format: 'jpg',

      transfer: transferId,

    });

  } catch (err) {

    console.error('generate-vip-transfer error:', err);

    const message = err instanceof Error ? err.message : 'Image generation failed, please try again';

    const status = message.includes('Invalid') || message.includes('Missing') ? 400 : 502;

    return c.json({ error: message }, status);

  }

});


