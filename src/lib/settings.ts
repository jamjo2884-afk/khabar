import { prisma } from "./prisma";
import { startOfTodayTehran } from "./date";
import type { ProviderInfo } from "./types";

export const PROVIDER_IDS = [
  "openai",
  "gemini",
  "openrouter",
  "anthropic",
  "deepseek",
  "custom",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export function isProviderId(value: string): value is ProviderId {
  return (PROVIDER_IDS as readonly string[]).includes(value);
}

export const PROVIDERS: ProviderInfo[] = [
  { id: "openai", label: "OpenAI", defaultModel: "gpt-4o-mini", needsBaseUrl: false },
  { id: "gemini", label: "Google Gemini", defaultModel: "gemini-2.0-flash", needsBaseUrl: false },
  { id: "openrouter", label: "OpenRouter", defaultModel: "openai/gpt-4o-mini", needsBaseUrl: false },
  { id: "anthropic", label: "Anthropic", defaultModel: "claude-3-5-sonnet-latest", needsBaseUrl: false },
  { id: "deepseek", label: "DeepSeek", defaultModel: "deepseek-chat", needsBaseUrl: false },
  { id: "custom", label: "سرویس دلخواه", defaultModel: "", needsBaseUrl: true },
];

export const SETTING_KEYS = {
  provider: "ai_provider",
  model: "ai_model",
  apiKey: "api_key",
  instructions: "rewrite_instructions",
  customBaseUrl: "custom_base_url",
  dailyLimit: "daily_limit",
} as const;

export const DEFAULT_DAILY_LIMIT = 50;
export const DEFAULT_PROVIDER: ProviderId = "openai";
export const DEFAULT_MODEL = "gpt-4o-mini";

const ENV_KEYS: Record<ProviderId, string[]> = {
  openai: ["OPENAI_API_KEY"],
  gemini: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
  openrouter: ["OPENROUTER_API_KEY"],
  anthropic: ["ANTHROPIC_API_KEY"],
  deepseek: ["DEEPSEEK_API_KEY"],
  custom: ["CUSTOM_API_KEY"],
};

export const DEFAULT_STYLE_GUIDE = `- لحن خبری، روشن و بی‌طرف.
- جمله‌های کوتاه؛ هر جمله یک ایده.
- پرهیز از صفت‌های تبلیغاتی و اغراق.
- نام‌ها و اعداد دقیقاً مانند متن منبع.
- بدون کلیشه و بدون جمله‌بندی تبلیغاتی.`;

export const DEFAULT_TEMPLATE = `# {عنوان}
یک بند لید کوتاه (حدود دو جمله) که مهم‌ترین خبر را می‌گوید.

دو یا سه بند توضیح، به ترتیب اهمیت.

یک بند پایانی با جزئیات تکمیلی.`;

export const DEFAULT_INSTRUCTIONS = `متن را با فارسی روان بازنویسی کن. هیچ خبر، عدد، نام یا نقل‌قول تازه‌ای اضافه نکن. اگر اطلاعاتی در منبع نیست، آن را ننویس.`;

export function defaultModelFor(provider: ProviderId): string {
  const info = PROVIDERS.find((item) => item.id === provider);
  return info?.defaultModel ?? DEFAULT_MODEL;
}

export function providerFromSetting(value: string | undefined): ProviderId {
  return value && isProviderId(value) ? value : DEFAULT_PROVIDER;
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await prisma.setting.findMany();
  const map: Record<string, string> = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

export function readEnvKey(provider: ProviderId): string {
  const candidates = [...ENV_KEYS[provider], "AI_API_KEY"];
  for (const name of candidates) {
    const value = process.env[name];
    if (value && value.trim().length > 0) return value.trim();
  }
  return "";
}

export function resolveApiKey(provider: ProviderId, storedKey: string | undefined): string {
  return readEnvKey(provider) || (storedKey ?? "").trim();
}

export async function getDailyLimit(): Promise<number> {
  const row = await prisma.setting.findUnique({ where: { key: SETTING_KEYS.dailyLimit } });
  const parsed = Number.parseInt(row?.value ?? "", 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_DAILY_LIMIT;
  return parsed;
}

/** تعداد بازنویسی‌های امروز از روی لاگ‌ها شمرده می‌شود. */
export async function countRewritesToday(): Promise<number> {
  return prisma.log.count({
    where: {
      message: { startsWith: "rewrite:" },
      createdAt: { gte: startOfTodayTehran() },
    },
  });
}

export interface RewriteBudget {
  limit: number;
  used: number;
  exceeded: boolean;
}

export async function getRewriteBudget(): Promise<RewriteBudget> {
  const [limit, used] = await Promise.all([getDailyLimit(), countRewritesToday()]);
  return { limit, used, exceeded: used >= limit };
}

/** مقادیر پیش‌فرض را فقط اگر وجود نداشته باشند می‌سازد. */
export async function ensureDefaults(): Promise<void> {
  const defaults: Array<[string, string]> = [
    [SETTING_KEYS.provider, DEFAULT_PROVIDER],
    [SETTING_KEYS.model, DEFAULT_MODEL],
    [SETTING_KEYS.apiKey, ""],
    [SETTING_KEYS.instructions, DEFAULT_INSTRUCTIONS],
    [SETTING_KEYS.customBaseUrl, ""],
    [SETTING_KEYS.dailyLimit, String(DEFAULT_DAILY_LIMIT)],
  ];

  await prisma.$transaction(
    defaults.map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, update: {}, create: { key, value } }),
    ),
  );

  const guideCount = await prisma.styleGuide.count();
  if (guideCount === 0) {
    await prisma.styleGuide.create({
      data: { name: "راهنمای پیش‌فرض", content: DEFAULT_STYLE_GUIDE, isActive: true },
    });
  }

  const templateCount = await prisma.template.count();
  if (templateCount === 0) {
    await prisma.template.create({ data: { name: "قالب پیش‌فرض", content: DEFAULT_TEMPLATE } });
  }
}
