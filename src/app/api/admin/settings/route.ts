import { NextResponse } from "next/server";
import {
  DEFAULT_DAILY_LIMIT,
  PROVIDERS,
  SETTING_KEYS,
  countRewritesToday,
  defaultModelFor,
  ensureDefaults,
  getDailyLimit,
  getSettingsMap,
  isProviderId,
  providerFromSetting,
  readEnvKey,
  setSetting,
  type ProviderId,
} from "@/lib/settings";
import { writeLog } from "@/lib/logs";
import { jsonError, readJsonObject, textField } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SettingsPayload {
  provider: ProviderId;
  model: string;
  customBaseUrl: string;
  rewriteInstructions: string;
  dailyLimit: number;
  hasApiKey: boolean;
  keyFromEnv: boolean;
  usageToday: number;
}

async function buildPayload(): Promise<SettingsPayload> {
  const map = await getSettingsMap();
  const provider = providerFromSetting(map[SETTING_KEYS.provider]);
  const envKey = readEnvKey(provider);
  const storedKey = (map[SETTING_KEYS.apiKey] ?? "").trim();
  const [dailyLimit, usageToday] = await Promise.all([getDailyLimit(), countRewritesToday()]);

  return {
    provider,
    model: (map[SETTING_KEYS.model] ?? "").trim() || defaultModelFor(provider),
    customBaseUrl: map[SETTING_KEYS.customBaseUrl] ?? "",
    rewriteInstructions: map[SETTING_KEYS.instructions] ?? "",
    dailyLimit,
    hasApiKey: Boolean(envKey || storedKey),
    keyFromEnv: Boolean(envKey),
    usageToday,
  };
}

export async function GET() {
  await ensureDefaults();
  return NextResponse.json({ settings: await buildPayload(), providers: PROVIDERS });
}

export async function POST(request: Request) {
  await ensureDefaults();

  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const rawProvider = textField(body, "provider");
  if (rawProvider && !isProviderId(rawProvider)) {
    return jsonError("ارائه‌دهنده انتخاب‌شده معتبر نیست.", 400);
  }
  if (isProviderId(rawProvider)) await setSetting(SETTING_KEYS.provider, rawProvider);

  const model = textField(body, "model");
  if (model) await setSetting(SETTING_KEYS.model, model);

  if (typeof body.customBaseUrl === "string") {
    await setSetting(SETTING_KEYS.customBaseUrl, body.customBaseUrl.trim());
  }

  if (typeof body.rewriteInstructions === "string") {
    await setSetting(SETTING_KEYS.instructions, body.rewriteInstructions.trim());
  }

  if (typeof body.apiKey === "string" && body.apiKey.trim().length > 0) {
    await setSetting(SETTING_KEYS.apiKey, body.apiKey.trim());
  }

  if (typeof body.dailyLimit === "number" || typeof body.dailyLimit === "string") {
    const limit = Number.parseInt(String(body.dailyLimit), 10);
    const value = Number.isFinite(limit) && limit > 0 && limit <= 1000 ? limit : DEFAULT_DAILY_LIMIT;
    await setSetting(SETTING_KEYS.dailyLimit, String(value));
  }

  await writeLog("INFO", "settings: updated");

  return NextResponse.json({ settings: await buildPayload(), providers: PROVIDERS });
}
