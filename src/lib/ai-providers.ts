import { prisma } from "./prisma";
import {
  DEFAULT_INSTRUCTIONS,
  SETTING_KEYS,
  defaultModelFor,
  getSettingsMap,
  providerFromSetting,
  resolveApiKey,
  type ProviderId,
} from "./settings";
import { composePrompt, type PromptInput } from "./prompt";

type AIErrorCode =
  | "missing_key"
  | "invalid_key"
  | "model_not_found"
  | "rate_limit"
  | "server"
  | "network"
  | "empty_response"
  | "bad_base_url";

class AIError extends Error {
  readonly code: AIErrorCode;

  constructor(code: AIErrorCode, message: string) {
    super(message);
    this.name = "AIError";
    this.code = code;
  }
}

export interface AIConfig {
  provider: ProviderId;
  model: string;
  apiKey: string;
  customBaseUrl: string;
}

export interface AIProvider {
  readonly provider: ProviderId;
  readonly model: string;
  rewrite(prompt: string): Promise<string>;
}

const REQUEST_TIMEOUT_MS = 120_000;

const SYSTEM_PROMPT =
  "شما یک ویرایشگر خبره فارسی‌زبان هستید. فقط بر پایه متن منبع می‌نویسید و هیچ اطلاعات تازه‌ای نمی‌سازید.";

const COMPATIBLE_BASE_URLS: Record<"openai" | "openrouter" | "deepseek" | "custom", string> = {
  openai: "https://api.openai.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
  deepseek: "https://api.deepseek.com",
  custom: "",
};

function redact(text: string, apiKey: string): string {
  if (!apiKey || apiKey.length < 6) return text;
  return text.split(apiKey).join("***");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

function readPath(value: unknown, path: Array<string | number>): unknown {
  let current: unknown = value;
  for (const key of path) {
    if (typeof key === "number") {
      if (!Array.isArray(current)) return undefined;
      current = current[key];
    } else {
      const record = asRecord(current);
      if (!record) return undefined;
      current = record[key];
    }
  }
  return current;
}

/** متن را از آرایه بلوک‌هایی مانند `content` یا `parts` بیرون می‌کشد. */
function readTextBlocks(value: unknown): string {
  if (!Array.isArray(value)) return "";
  const parts: string[] = [];
  for (const item of value) {
    const text = readPath(item, ["text"]);
    if (typeof text === "string" && text.trim().length > 0) parts.push(text.trim());
  }
  return parts.join("\n").trim();
}

function httpError(status: number, body: string, apiKey: string, model: string): AIError {
  if (status === 401 || status === 403) {
    return new AIError("invalid_key", "کلید API نامعتبر است یا دسترسی ندارد. کلید را بررسی کنید.");
  }
  if (status === 404) {
    return new AIError("model_not_found", `مدل «${model}» در این سرویس پیدا نشد. نام مدل را بررسی کنید.`);
  }
  if (status === 429) {
    return new AIError("rate_limit", "محدودیت نرخ درخواست فعال شد. کمی بعد دوباره تلاش کنید.");
  }
  if (status === 400 && /model/i.test(body)) {
    return new AIError("model_not_found", `مدل «${model}» پذیرفته نشد. نام مدل را بررسی کنید.`);
  }
  if (status >= 500) {
    return new AIError("server", "سرویس هوش مصنوعی خطای داخلی داد. دوباره تلاش کنید.");
  }
  return new AIError("server", `درخواست بازنویسی ناموفق بود (کد ${status}). ${redact(body.slice(0, 300), apiKey)}`);
}

async function postJson(url: string, init: RequestInit, apiKey: string, model: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch {
    throw new AIError("network", "ارتباط با سرویس هوش مصنوعی برقرار نشد. اتصال شبکه را بررسی کنید.");
  }

  const body = await response.text();
  if (!response.ok) throw httpError(response.status, body, apiKey, model);

  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new AIError("server", "پاسخ سرویس هوش مصنوعی قابل خواندن نبود.");
  }
}

interface ProviderSpec {
  url: (config: AIConfig) => string;
  headers: (apiKey: string) => Record<string, string>;
  body: (model: string, prompt: string) => unknown;
  extract: (payload: unknown) => string;
}

function specFor(config: AIConfig): ProviderSpec {
  switch (config.provider) {
    case "anthropic":
      return {
        url: () => "https://api.anthropic.com/v1/messages",
        headers: (apiKey) => ({
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        }),
        body: (model, prompt) => ({
          model,
          max_tokens: 4096,
          temperature: 0.4,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: prompt }],
        }),
        extract: (payload) => readTextBlocks(readPath(payload, ["content"])),
      };

    case "gemini":
      return {
        url: (current) =>
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            current.model,
          )}:generateContent`,
        headers: (apiKey) => ({ "content-type": "application/json", "x-goog-api-key": apiKey }),
        body: (_model, prompt) => ({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          generationConfig: { temperature: 0.4 },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
        extract: (payload) => readTextBlocks(readPath(payload, ["candidates", 0, "content", "parts"])),
      };

    default: {
      const baseUrl = config.provider === "custom" ? config.customBaseUrl : COMPATIBLE_BASE_URLS[config.provider];
      return {
        url: () => `${baseUrl.replace(/\/+$/, "")}/chat/completions`,
        headers: (apiKey) => ({
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        }),
        body: (model, prompt) => ({
          model,
          temperature: 0.4,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
        }),
        extract: (payload) => {
          const content = readPath(payload, ["choices", 0, "message", "content"]);
          return typeof content === "string"
            ? content
            : readTextBlocks(readPath(payload, ["choices", 0, "message", "parts"]));
        },
      };
    }
  }
}

export function createProvider(config: AIConfig): AIProvider {
  if (!config.apiKey) {
    throw new AIError("missing_key", "کلید API تنظیم نشده است. آن را در .env.local یا صفحه تنظیمات ذخیره کنید.");
  }
  if (config.provider === "custom" && !config.customBaseUrl) {
    throw new AIError("bad_base_url", "برای سرویس دلخواه، نشانی پایه API را در تنظیمات وارد کنید.");
  }

  const spec = specFor(config);

  return {
    provider: config.provider,
    model: config.model,
    async rewrite(prompt: string): Promise<string> {
      const payload = await postJson(
        spec.url(config),
        {
          method: "POST",
          headers: spec.headers(config.apiKey),
          body: JSON.stringify(spec.body(config.model, prompt)),
        },
        config.apiKey,
        config.model,
      );

      const text = spec.extract(payload).trim();
      if (text.length === 0) {
        throw new AIError("empty_response", "مدل خروجی خالی برگرداند. دوباره تلاش کنید.");
      }
      return text;
    },
  };
}

export async function loadAIConfig(): Promise<AIConfig> {
  const map = await getSettingsMap();
  const provider = providerFromSetting(map[SETTING_KEYS.provider]);

  return {
    provider,
    model: (map[SETTING_KEYS.model] ?? "").trim() || defaultModelFor(provider),
    apiKey: resolveApiKey(provider, map[SETTING_KEYS.apiKey]),
    customBaseUrl:
      (process.env.CUSTOM_API_BASE_URL ?? "").trim() || (map[SETTING_KEYS.customBaseUrl] ?? "").trim(),
  };
}

export async function promptParts() {
  const [guide, template, instructionsRow] = await Promise.all([
    prisma.styleGuide.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
    prisma.template.findFirst({ orderBy: { createdAt: "asc" } }),
    prisma.setting.findUnique({ where: { key: SETTING_KEYS.instructions } }),
  ]);
  return {
    styleGuide: guide?.content.trim() || "راهنمای سبک فعالی ثبت نشده است.",
    template: template?.content.trim() || "ساختار آزاد خبری.",
    instructions: instructionsRow?.value.trim() || DEFAULT_INSTRUCTIONS,
  };
}

export async function buildPrompt(input: PromptInput): Promise<string> {
  return composePrompt(input, await promptParts());
}

export interface RewriteResult {
  text: string;
  provider: ProviderId;
  model: string;
}

export async function runRewrite(input: PromptInput): Promise<RewriteResult> {
  const config = await loadAIConfig();
  const provider = createProvider(config);
  const prompt = await buildPrompt(input);
  const text = await provider.rewrite(prompt);
  return { text, provider: config.provider, model: config.model };
}

export function aiErrorMessage(error: unknown): string {
  if (error instanceof AIError) return error.message;
  return "بازنویسی ناموفق بود. دوباره تلاش کنید.";
}
