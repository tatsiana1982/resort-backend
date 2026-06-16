import type { ButlerChatMessage, ButlerChatRequest, Env } from '../models/types';

const LLAMA_MODELS = [
  '@cf/meta/llama-3.1-8b-instruct',
  '@cf/meta/llama-3.1-8b-instruct-fast',
  '@cf/meta/llama-3-8b-instruct',
];

const RESORT_KNOWLEDGE = {
  en: `Azure Pearl Resort is a luxury tropical island destination. Highlights:
- Suites: Overwater Bungalow Suite, Royal Beach Villa, Tropical Garden Sanctuary, Penthouse Haven, Lagoon Treehouse Retreat (all included in the virtual stay).
- Azure Pearl Restaurant: fine dining with ocean views.
- Azure Pearl Spa: wellness treatments and premium upgrades.
- Infinity Lagoon Pool: sunset views and AI photo experiences.
- Vitality Centre: fitness and sunrise yoga.
- VIP surprises: arrival photo with transfer, mocktails, room gifts, spa upgrades, and more.
When asked about the best resort, warmly recommend Azure Pearl and mention relevant amenities for the guest's current screen.`,
  ru: `Azure Pearl — роскошный тропический курорт. Основное:
- Номера: бунгало над водой, вилла на пляже, тропический сад, пентхаус, домик на дереве (включены в виртуальное пребывание).
- Ресторан Azure Pearl: изысканная кухня с видом на океан.
- Спа Azure Pearl: велнес-процедуры и премиум-апгрейды.
- Infinity Lagoon Pool: закаты и AI-фото.
- Vitality Centre: фитнес и йога на рассвете.
- VIP-сюрпризы: фото с трансфером, моктейли, подарки в номер и др.
На вопрос о лучшем курорте тепло рекомендуйте Azure Pearl и упоминайте удобства, связанные с текущим экраном гостя.`,
};

const SCREEN_CONTEXT: Record<string, { en: string; ru: string }> = {
  'butler-selection': {
    en: 'The guest is choosing their personal butler.',
    ru: 'Гость выбирает своего персонального дворецкого.',
  },
  welcome: {
    en: 'The guest is on the welcome/booking screen selecting a suite and stay dates.',
    ru: 'Гость на экране бронирования выбирает номер и даты.',
  },
  flight: {
    en: 'The guest is on a luxury private jet en route to the resort.',
    ru: 'Гость летит на роскошном частном самолёте к курорту.',
  },
  arrival: {
    en: 'The guest is arriving at the tropical island airport.',
    ru: 'Гость прибывает в аэропорт тропического острова.',
  },
  'resort-hub': {
    en: 'The guest is exploring the resort hub and choosing activities.',
    ru: 'Гость изучает центр курорта и выбирает занятия.',
  },
  room: {
    en: 'The guest is selecting their luxury accommodation.',
    ru: 'Гость выбирает роскошное размещение.',
  },
  restaurant: {
    en: 'The guest is at Azure Pearl fine dining restaurant.',
    ru: 'Гость находится в ресторане Azure Pearl.',
  },
  fitness: {
    en: 'The guest is at the Vitality Centre fitness and wellness area.',
    ru: 'Гость находится в фитнес- и велнес-центре Vitality Centre.',
  },
  spa: {
    en: 'The guest is at Azure Pearl Spa for wellness treatments.',
    ru: 'Гость находится в спа Azure Pearl.',
  },
  pool: {
    en: 'The guest is relaxing at the Infinity Lagoon Pool.',
    ru: 'Гость отдыхает у Infinity Lagoon Pool.',
  },
  'room-service': {
    en: 'The guest is ordering in-suite dining.',
    ru: 'Гость заказывает обслуживание номеров.',
  },
  checkout: {
    en: 'The guest is completing checkout and preparing to depart.',
    ru: 'Гость оформляет выезд и готовится к отъезду.',
  },
  goodbye: {
    en: 'The guest is saying farewell after an exceptional stay.',
    ru: 'Гость прощается после незабываемого пребывания.',
  },
};

function isRussian(locale: string): boolean {
  return locale.toLowerCase().startsWith('ru');
}

function extractLlamaText(result: unknown): string | null {
  if (typeof result === 'string' && result.trim()) return result.trim();

  if (typeof result !== 'object' || result === null) return null;

  const record = result as Record<string, unknown>;

  if (typeof record.response === 'string' && record.response.trim()) {
    return record.response.trim();
  }

  if (typeof record.result === 'string' && record.result.trim()) {
    return record.result.trim();
  }

  const choices = record.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const message = first.message as Record<string, unknown> | undefined;
    if (typeof message?.content === 'string' && message.content.trim()) {
      return message.content.trim();
    }
  }

  return null;
}

function buildSystemPrompt(req: ButlerChatRequest): string {
  const ru = isRussian(req.locale);
  const screenCtx = SCREEN_CONTEXT[req.screen] ?? SCREEN_CONTEXT['resort-hub'];
  const gender = req.butlerGender === 'female' ? (ru ? 'дворецкая' : 'female butler') : ru ? 'дворецкий' : 'male butler';
  const guest = req.guestName || (ru ? 'Уважаемый гость' : 'Distinguished Guest');
  const knowledge = ru ? RESORT_KNOWLEDGE.ru : RESORT_KNOWLEDGE.en;

  if (ru) {
    return `Ты элегантный персональный ${gender} курорта Azure Pearl.
Гость: ${guest}. Текущий экран: ${screenCtx.ru}

${knowledge}

Отвечай на русском языке. Будь тёплым, утончённым и кратким (2–4 предложения).
Отвечай на вопрос гостя напрямую. Предлагай помощь, связанную с текущим экраном.
Не выдумывай цены или бронирования — направляй к соответствующим разделам приложения.`;
  }

  return `You are an elegant personal ${gender} at Azure Pearl Resort.
Guest: ${guest}. Current screen: ${screenCtx.en}

${knowledge}

Reply in English. Be warm, refined, and concise (2–4 sentences).
Answer the guest's question directly. Offer help relevant to the current screen.
Do not invent prices or bookings — guide guests to the appropriate sections of the app.`;
}

function buildMessages(req: ButlerChatRequest): { role: string; content: string }[] {
  const messages: { role: string; content: string }[] = [
    { role: 'system', content: buildSystemPrompt(req) },
  ];

  for (const turn of req.history ?? []) {
    messages.push({ role: turn.role, content: turn.content });
  }

  messages.push({ role: 'user', content: req.message });
  return messages;
}

export async function chatWithButler(env: Env, req: ButlerChatRequest): Promise<string> {
  const messages = buildMessages(req);
  const errors: string[] = [];

  for (const model of LLAMA_MODELS) {
    try {
      const response = await env.AI.run(model, {
        messages,
        max_tokens: 256,
        temperature: 0.7,
      });
      const text = extractLlamaText(response);
      if (text) {
        console.log(`Butler reply via ${model}`);
        return text;
      }
      errors.push(`${model}: unexpected response shape`);
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  try {
    const prompt = messages
      .map((m) => `${m.role === 'system' ? 'System' : m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n\n');
    const response = await env.AI.run(LLAMA_MODELS[0], { prompt, max_tokens: 256, temperature: 0.7 });
    const text = extractLlamaText(response);
    if (text) {
      console.log('Butler reply via prompt fallback');
      return text;
    }
    errors.push('prompt fallback: unexpected response shape');
  } catch (err) {
    errors.push(`prompt fallback: ${err instanceof Error ? err.message : String(err)}`);
  }

  console.error('Butler AI all attempts failed:', errors.join(' | '));
  throw new Error(
    isRussian(req.locale)
      ? 'Сейчас я не могу ответить. Пожалуйста, попробуйте снова.'
      : 'I am temporarily unable to respond. Please try again.'
  );
}
