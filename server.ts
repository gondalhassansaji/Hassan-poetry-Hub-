import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_FREE_MODELS = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;
type FreeModelId = (typeof ALLOWED_FREE_MODELS)[number];

let activeModel: FreeModelId = 'gemini-helium';
let quotaExhausted = false;
let quotaExhaustedAt: string | null = null;
let lastErrorMessage: string | null = null;

interface UsageStat {
  id: string;
  feature: string;
  model: string;
  language: string;
  status: 'success' | 'quota_exceeded' | 'error';
  timestamp: string;
}

const usageStats = {
  totalRequests: 0,
  successfulRequests: 0,
  quotaErrors: 0,
  otherErrors: 0,
  history: [] as UsageStat[],
};

// Lightweight per-IP rate limiting (sliding window 15 req / minute)
const ipBuckets = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const stamps = (ipBuckets.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (stamps.length >= RATE_LIMIT_MAX) {
    ipBuckets.set(ip, stamps);
    return false;
  }
  stamps.push(now);
  ipBuckets.set(ip, stamps);
  return true;
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function getAiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function pushUsage(entry: UsageStat) {
  usageStats.totalRequests += 1;
  if (entry.status === 'success') usageStats.successfulRequests += 1;
  if (entry.status === 'quota_exceeded') usageStats.quotaErrors += 1;
  if (entry.status === 'error') usageStats.otherErrors += 1;
  usageStats.history.unshift(entry);
  if (usageStats.history.length > 40) {
    usageStats.history.pop();
  }
}

function extractGeminiError(err: unknown): { status: number; isQuota: boolean; messageUr: string; raw: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    quotaExhausted = true;
    quotaExhaustedAt = new Date().toISOString();
    return {
      status: 429,
      isQuota: true,
      raw,
      messageUr:
        'فری ٹئیر (Free Tier) کا موجودہ AI کوٹہ مکمل ہو چکا ہے۔ پالیسی کے مطابق کسی پیڈ ماڈل پر سوئچ نہیں کیا گیا۔ براہِ کرم کچھ دیر بعد دوبارہ کوشش کریں، باقی پوری ویب سائٹ معمول کے مطابق کام کر رہی ہے۔',
    };
  }

  if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
    return {
      status: 503,
      isQuota: false,
      raw,
      messageUr:
        'Gemini API کی کنکشن دستیاب نہیں یا کنفیگریشن مکمل نہیں ہے۔ براہِ کرم AI Studio کے Settings > Secrets پینل میں GEMINI_API_KEY چیک کریں۔',
    };
  }

  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      isQuota: false,
      raw,
      messageUr:
        'منتخب کردہ فری Gemini ماڈل اس وقت دستیاب نہیں ہے۔ براہِ کرم کچھ دیر بعد دوبارہ کوشش کریں۔',
    };
  }

  return {
    status: 500,
    isQuota: false,
    raw,
    messageUr: 'AI شاعری اسسٹنٹ سے رابطے میں عارضی مسئلہ پیش آیا ہے۔ براہِ کرم چند لمحوں بعد دوبارہ کوشش کریں۔',
  };
}

const POETRY_SYSTEM_INSTRUCTION = `You are "میرا AI شاعری اسسٹنٹ" (My AI Poetry Assistant) for the prestigious Urdu poetry website HASSAN POETRY HUB (حسن پوئٹری ہب).

STRICT RULES:
1. Write ONLY original, refined, emotionally resonant poetry and literary prose. Never copy famous copyrighted poems.
2. Strictly follow the user's requested LANGUAGE (Urdu, Punjabi Shahmukhi, Punjabi Gurmukhi, English, Hindi, Arabic, Roman Urdu, or Roman Punjabi), TOPIC, MOOD, and LENGTH (two-line sher, four-line qita, ghazal, nazm, translation, edit, improvement, rhyme list, explanation, or title ideas).
3. For Urdu poetry, preserve authentic poetic meter (وزن), rhyme (قافیہ), and refrain (ردیف) whenever possible, using crisp proper Urdu Nastaliq script.
4. Keep formatting clean and readable with line breaks between couplets and no unnecessary markdown clutter or emojis.
5. Be respectful, cultured, and encouraging.`;

const poetryRequestSchema = z.object({
  prompt: z.string().trim().min(2).max(2000),
  feature: z.string().trim().min(1).max(80).default('poetry_generate'),
  language: z.string().trim().min(1).max(50).default('Urdu'),
  mood: z.string().trim().max(60).optional(),
  length: z.string().trim().max(60).optional(),
  model: z.enum(ALLOWED_FREE_MODELS).optional(),
});

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(4000),
      })
    )
    .min(1)
    .max(24),
  language: z.string().trim().min(1).max(50).default('Urdu'),
  model: z.enum(ALLOWED_FREE_MODELS).optional(),
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers suitable for AI Studio iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'hassan-poetry-hub' });
});

app.get('/api/ai/status', (_req, res) => {
  const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  res.json({
    connected: hasKey && !quotaExhausted,
    apiKeyConfigured: hasKey,
    tier: 'Free Tier Only',
    selectedModel: activeModel,
    allowedModels: ALLOWED_FREE_MODELS,
    quotaExhausted,
    quotaExhaustedAt,
    lastError: lastErrorMessage,
    rateLimitPerMinute: RATE_LIMIT_MAX,
    usage: usageStats,
  });
});

app.post('/api/ai/reset-quota-state', (_req, res) => {
  quotaExhausted = false;
  quotaExhaustedAt = null;
  lastErrorMessage = null;
  res.json({ ok: true, quotaExhausted: false });
});

app.post('/api/ai/poetry', async (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      error: 'آپ نے ایک منٹ میں زیادہ درخواستیں بھیجی ہیں۔ براہِ کرم چند سیکنڈ بعد دوبارہ کوشش کریں۔',
      code: 'RATE_LIMITED',
    });
  }

  const parsed = poetryRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'براہِ کرم درست اور مکمل درخواست لکھیں۔',
      code: 'INVALID_INPUT',
    });
  }

  if (quotaExhausted) {
    return res.status(429).json({
      error:
        'فری ٹئیر (Free Tier) کا موجودہ AI کوٹہ مکمل ہو چکا ہے۔ پالیسی کے مطابق پیڈ ماڈل پر سوئچ نہیں کیا گیا۔ براہِ کرم بعد میں "دوبارہ چیک کریں" بٹن دبائیں یا کچھ دیر بعد کوشش کریں۔',
      code: 'QUOTA_EXHAUSTED',
    });
  }

  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'سرور پر GEMINI_API_KEY ابھی ترتیب نہیں دی گئی۔ براہِ کرم AI Studio کے Settings > Secrets پینل میں مفت Gemini API Key شامل کریں۔',
      code: 'MISSING_API_KEY',
    });
  }

  const { prompt, feature, language, mood, length, model } = parsed.data;
  const chosenModel: FreeModelId = model && ALLOWED_FREE_MODELS.includes(model) ? model : activeModel;
  activeModel = chosenModel;

  const structuredPrompt = [
    `مطلوبہ سہولت: ${feature}`,
    `زبان: ${language}`,
    mood ? `مزاج / موضوع: ${mood}` : '',
    length ? `لمبائی / انداز: ${length}` : '',
    `صارف کا حکم:\n${prompt}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: chosenModel,
      system_instruction: POETRY_SYSTEM_INSTRUCTION,
      input: structuredPrompt,
      store: false,
    });

    const text = (interaction.output_text || '').trim();
    if (!text) {
      throw new Error('Empty response from Gemini model');
    }

    lastErrorMessage = null;
    pushUsage({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      feature,
      model: chosenModel,
      language,
      status: 'success',
      timestamp: new Date().toISOString(),
    });

    return res.json({
      text,
      model: chosenModel,
      tier: 'Free Tier Only',
    });
  } catch (err) {
    const info = extractGeminiError(err);
    lastErrorMessage = info.messageUr;
    pushUsage({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      feature,
      model: chosenModel,
      language,
      status: info.isQuota ? 'quota_exceeded' : 'error',
      timestamp: new Date().toISOString(),
    });
    return res.status(info.status).json({
      error: info.messageUr,
      code: info.isQuota ? 'QUOTA_EXHAUSTED' : 'API_ERROR',
    });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      error: 'آپ نے ایک منٹ میں زیادہ پیغامات بھیجے ہیں۔ براہِ کرم چند سیکنڈ انتظار کریں۔',
      code: 'RATE_LIMITED',
    });
  }

  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'براہِ کرم درست پیغام تحریر کریں۔',
      code: 'INVALID_INPUT',
    });
  }

  if (quotaExhausted) {
    return res.status(429).json({
      error:
        'فری ٹئیر (Free Tier) کا موجودہ AI کوٹہ مکمل ہو چکا ہے۔ پالیسی کے مطابق کسی پیڈ ماڈل پر سوئچ نہیں کیا گیا۔',
      code: 'QUOTA_EXHAUSTED',
    });
  }

  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'سرور پر GEMINI_API_KEY دستیاب نہیں ہے۔ براہِ کرم Settings > Secrets پینل میں مفت Gemini API Key شامل کریں۔',
      code: 'MISSING_API_KEY',
    });
  }

  const { messages, language, model } = parsed.data;
  const chosenModel: FreeModelId = model && ALLOWED_FREE_MODELS.includes(model) ? model : activeModel;

  const formattedInput = messages.map((m) => ({
    type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
    content: [{ type: 'text' as const, text: m.content }],
  }));

  try {
    const interaction = await ai.interactions.create({
      model: chosenModel,
      system_instruction: `${POETRY_SYSTEM_INSTRUCTION}\n\nPreferred response language unless the user explicitly asks otherwise: ${language}.`,
      input: formattedInput,
      store: false,
    });

    const text = (interaction.output_text || '').trim();
    if (!text) {
      throw new Error('Empty chat response');
    }

    lastErrorMessage = null;
    pushUsage({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      feature: 'ai_chat',
      model: chosenModel,
      language,
      status: 'success',
      timestamp: new Date().toISOString(),
    });

    return res.json({
      text,
      model: chosenModel,
      tier: 'Free Tier Only',
    });
  } catch (err) {
    const info = extractGeminiError(err);
    lastErrorMessage = info.messageUr;
    pushUsage({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      feature: 'ai_chat',
      model: chosenModel,
      language,
      status: info.isQuota ? 'quota_exceeded' : 'error',
      timestamp: new Date().toISOString(),
    });
    return res.status(info.status).json({
      error: info.messageUr,
      code: info.isQuota ? 'QUOTA_EXHAUSTED' : 'API_ERROR',
    });
  }
});

// Dynamic sitemap & robots
app.get('/sitemap.xml', (req, res) => {
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const pages = ['', 'library', 'categories', 'trending', 'daily', 'ai', 'studio', 'about', 'contact', 'privacy', 'terms'];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${origin}/${p ? `?page=${p}` : ''}</loc><changefreq>daily</changefreq></url>`)
    .join('\n')}\n</urlset>`;
  res.setHeader('Content-Type', 'application/xml');
  res.send(xml);
});

app.get('/robots.txt', (req, res) => {
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  res.setHeader('Content-Type', 'text/plain');
  res.send(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.join(__dirname, 'dist', 'index.html'));

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HASSAN POETRY HUB running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
