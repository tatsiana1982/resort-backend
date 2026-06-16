export interface Env {
  AI: Ai;
  DB: D1Database;
  IMAGES?: R2Bucket;
  FRONTEND_URL: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_WEBHOOK_ID?: string;
  PAYPAL_USE_LIVE?: string;
}

export interface RoomOption {
  id: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  features: string[];
  size: string;
  pricePerNight?: number;
}

export interface PurchasedItem {
  id: string;
  name: string;
  price: number;
  category: string;
  emoji: string;
  isVipSurprise?: boolean;
}

export interface VipItem {
  id: string;
  name: string;
  price: number;
  category: string;
  emoji: string;
}

export interface ButlerChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ButlerChatRequest {
  message: string;
  screen: string;
  locale: string;
  guestName: string;
  butlerGender: string;
  history?: ButlerChatMessage[];
}

export interface PayRequest {
  itemId: string;
  sessionId: string;
}

export interface CheckoutRequest {
  sessionId: string;
  guestName: string;
  roomId?: string;
  roomName?: string;
  stayDuration: number;
  checkInDate?: string;
  purchasedItems: PurchasedItem[];
  generatedImages?: { id: string; scene: string; url: string; format: string }[];
}

export interface SendLetterRequest {
  guestName: string;
  stayDuration: number;
  roomName?: string;
  userPhoto?: string;
  sessionId: string;
}

export interface ValidatedUpload {
  file: File;
  buffer: ArrayBuffer;
  mimeType: string;
  size: number;
}

export interface StoredImage {
  id: string;
  url: string;
  downloadUrl: string;
  storageKey?: string;
  isDataUrl: boolean;
}

export type ImageFormat = 'jpg' | 'png' | 'webp';

export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const VIP_ITEMS: VipItem[] = [
  { id: 'vip-arrival', name: 'VIP Arrival Experience', price: 1, category: 'VIP', emoji: '🌟' },
  { id: 'exclusive-mocktail', name: 'Exclusive Mocktail', price: 1, category: 'VIP', emoji: '🍹' },
  { id: 'room-gift', name: 'Room Welcome Gift', price: 1, category: 'VIP', emoji: '🎁' },
  { id: 'spa-premium', name: 'Spa Premium Upgrade', price: 1, category: 'VIP', emoji: '👑' },
  { id: 'premium-dinner', name: 'Premium Dinner', price: 1, category: 'VIP', emoji: '🍽️' },
  { id: 'photo-album', name: 'Photo Album', price: 1, category: 'VIP', emoji: '📸' },
  { id: 'resort-tshirt', name: 'Resort T-Shirt', price: 1, category: 'VIP', emoji: '👕' },
];

export const SCENE_PROMPTS: Record<string, string> = {
  flight: 'luxury private jet cabin at golden hour, champagne service, elegant travel atmosphere, cinematic lighting',
  arrival: 'tropical island airport arrival, turquoise lagoon, palm trees, luxury resort welcome, warm sunset light',
  'resort-hub': 'luxury tropical resort overview, infinity pools, palm trees, azure ocean, golden hour',
  room: 'luxurious overwater bungalow suite, glass floor, tropical lagoon view, elegant interior design',
  restaurant: 'fine dining restaurant with ocean view, candlelight, elegant table setting, gourmet cuisine',
  fitness: 'premium resort fitness centre, sunrise yoga deck overlooking lagoon, wellness atmosphere',
  spa: 'luxury spa sanctuary, tropical flowers, serene treatment room, soft ambient lighting',
  pool: 'infinity pool overlooking turquoise ocean at sunset, luxury resort, golden reflections',
  'room-service': 'elegant in-suite dining setup, luxury hotel room, gourmet breakfast tray, ocean view',
  checkout: 'elegant resort departure lounge, farewell atmosphere, luxury travel memories',
  goodbye: 'tropical resort farewell scene, sunset over lagoon, memorable vacation atmosphere',
  tshirt: 'person wearing Azure Pearl Resort luxury branded t-shirt at tropical resort, preserve exact face identity',
  album: 'luxury resort photo album collage, tropical paradise memories, golden hour lighting',
};

export type TransferId = 'luxury-car' | 'speedboat';

export const TRANSFER_PROMPTS: Record<TransferId, string> = {
  'luxury-car':
    'same person arriving at tropical luxury resort in black Rolls-Royce Cullinan, red carpet, palm trees, golden hour',
  speedboat:
    'same person arriving by luxury private speedboat at tropical island marina, turquoise lagoon, champagne welcome, sunset',
};

export const TSHIRT_PROMPT =
  'same person wearing Azure Pearl Resort luxury branded navy and gold t-shirt, tropical resort background, preserve exact face identity, photorealistic portrait';
