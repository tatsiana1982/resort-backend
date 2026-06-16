import type { Env, TransferId } from '../models/types';
import { SCENE_PROMPTS, TRANSFER_PROMPTS, TSHIRT_PROMPT } from '../models/types';

const FLUX_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const IMG2IMG_MODEL = '@cf/runwayml/stable-diffusion-v1-5-img2img';
const SDXL_MODEL = '@cf/stabilityai/stable-diffusion-xl-base-1.0';

const IDENTITY_PREFIX =
  'Photorealistic portrait of the same person from the reference photo, preserving exact facial features, skin tone, hair, and identity. ';

async function aiResultToBuffer(result: unknown): Promise<ArrayBuffer> {
  if (result instanceof ArrayBuffer) return result;
  if (result instanceof Uint8Array) return result.buffer.slice(result.byteOffset, result.byteOffset + result.byteLength);
  if (result instanceof ReadableStream) {
    const reader = result.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    return merged.buffer;
  }
  if (typeof result === 'object' && result !== null) {
    const record = result as Record<string, unknown>;
    if ('image' in record) return aiResultToBuffer(record.image);
    if ('data' in record) return aiResultToBuffer(record.data);
  }
  throw new Error('Unexpected AI image response format');
}

function buildPrompt(scene: string): string {
  const scenePrompt = SCENE_PROMPTS[scene] ?? SCENE_PROMPTS['resort-hub'];
  return `${IDENTITY_PREFIX}${scenePrompt}. Ultra high quality, cinematic lighting, luxury resort atmosphere, 8k detail.`;
}

async function bufferToImageB64(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function runImg2Img(ai: Env['AI'], prompt: string, photoBuffer: ArrayBuffer): Promise<ArrayBuffer> {
  const image_b64 = await bufferToImageB64(photoBuffer);
  const result = await ai.run(IMG2IMG_MODEL, {
    prompt,
    image_b64,
    strength: 0.62,
    num_steps: 20,
  });
  return aiResultToBuffer(result);
}

async function runFlux(ai: Env['AI'], prompt: string, photoBuffer?: ArrayBuffer): Promise<ArrayBuffer> {
  const inputs: Record<string, unknown> = { prompt };
  if (photoBuffer) {
    inputs.image = Array.from(new Uint8Array(photoBuffer));
  }
  const result = await ai.run(FLUX_MODEL, inputs);
  return aiResultToBuffer(result);
}

async function runFluxB64(ai: Env['AI'], prompt: string, photoBuffer: ArrayBuffer): Promise<ArrayBuffer> {
  const image_b64 = await bufferToImageB64(photoBuffer);
  const result = await ai.run(FLUX_MODEL, { prompt, image_b64 });
  return aiResultToBuffer(result);
}

async function runSdxlImg2Img(ai: Env['AI'], prompt: string, photoBuffer: ArrayBuffer): Promise<ArrayBuffer> {
  const image_b64 = await bufferToImageB64(photoBuffer);
  const result = await ai.run(SDXL_MODEL, {
    prompt,
    image_b64,
    strength: 0.58,
    num_steps: 20,
    guidance: 7.5,
  });
  return aiResultToBuffer(result);
}

export async function generateResortImage(
  env: Env,
  options: { photoBuffer: ArrayBuffer; scene: string }
): Promise<ArrayBuffer> {
  const prompt = buildPrompt(options.scene);

  try {
    return await runFlux(env.AI, prompt, options.photoBuffer);
  } catch {
    try {
      return await runImg2Img(env.AI, prompt, options.photoBuffer);
    } catch {
      return await runFlux(env.AI, prompt);
    }
  }
}

function buildTransferPrompt(transferId: TransferId): string {
  const transferPrompt = TRANSFER_PROMPTS[transferId] ?? TRANSFER_PROMPTS['luxury-car'];
  return `${IDENTITY_PREFIX}${transferPrompt}. Ultra high quality, cinematic lighting, luxury VIP resort arrival, 8k detail.`;
}

export async function generateVipTransferImage(
  env: Env,
  options: { photoBuffer: ArrayBuffer; transferId: TransferId }
): Promise<ArrayBuffer> {
  const prompt = buildTransferPrompt(options.transferId);
  const { photoBuffer } = options;
  const errors: string[] = [];

  try {
    const buffer = await runSdxlImg2Img(env.AI, prompt, photoBuffer);
    console.log('VIP transfer image generated via SDXL');
    return buffer;
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  try {
    const buffer = await runImg2Img(env.AI, prompt, photoBuffer);
    console.log('VIP transfer image generated via SD1.5 img2img');
    return buffer;
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  try {
    const buffer = await runFluxB64(env.AI, prompt, photoBuffer);
    console.log('VIP transfer image generated via Flux');
    return buffer;
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  try {
    const buffer = await runFlux(env.AI, prompt, photoBuffer);
    console.log('VIP transfer image generated via Flux (array input)');
    return buffer;
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  console.error('VIP transfer image generation failed:', errors.join(' | '));
  throw new Error('Image generation failed, please try again');
}

function buildTshirtPrompt(): string {
  return `${IDENTITY_PREFIX}${TSHIRT_PROMPT}. Ultra high quality, cinematic lighting, luxury resort atmosphere, 8k detail.`;
}

export async function generateResortTshirtImage(
  env: Env,
  options: { photoBuffer: ArrayBuffer }
): Promise<ArrayBuffer> {
  const prompt = buildTshirtPrompt();
  const { photoBuffer } = options;
  const errors: string[] = [];

  for (const [name, fn] of [
    ['SDXL', () => runSdxlImg2Img(env.AI, prompt, photoBuffer)],
    ['SD1.5', () => runImg2Img(env.AI, prompt, photoBuffer)],
    ['Flux b64', () => runFluxB64(env.AI, prompt, photoBuffer)],
    ['Flux', () => runFlux(env.AI, prompt, photoBuffer)],
  ] as const) {
    try {
      const buffer = await fn();
      console.log(`Resort t-shirt image generated via ${name}`);
      return buffer;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  console.error('Resort t-shirt image generation failed:', errors.join(' | '));
  throw new Error('Image generation failed, please try again');
}
