import { NextResponse } from "next/server";
import { aiErrorMessage, runRewrite } from "@/lib/ai-providers";
import { checkRewrite } from "@/lib/verify";
import { getRewriteBudget } from "@/lib/settings";
import { extractFromUrl } from "@/lib/extract";
import { writeLog } from "@/lib/logs";
import { jsonError, readJsonObject, textField } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_URLS = 10;

interface SourceEntry {
  label: string;
  url: string | null;
  text: string | null;
  error?: string;
}

type ReadableEntry = SourceEntry & { text: string };

function sourceStatuses(entries: SourceEntry[]) {
  return entries.map((entry) => ({
    label: entry.label,
    url: entry.url,
    ok: entry.text !== null,
    ...(entry.error ? { error: entry.error } : {}),
  }));
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const title = textField(body, "title");
  const text = textField(body, "text");

  const rawUrls = Array.isArray(body.urls) ? body.urls : [];
  const urls = rawUrls
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  if (urls.length > MAX_URLS) return jsonError(`حداکثر ${MAX_URLS} لینک مجاز است.`, 400);
  if (!text && urls.length === 0) return jsonError("متن یا حداقل یک لینک لازم است.", 400);

  const budget = await getRewriteBudget();
  if (budget.exceeded) {
    return jsonError(`سقف بازنویسی روزانه (${budget.limit} مورد) پر شده است.`, 429, {
      limit: budget.limit,
      used: budget.used,
    });
  }

  const extracted = await Promise.allSettled(urls.map((url) => extractFromUrl(url)));

  const entries: SourceEntry[] = text ? [{ label: title || "متن ورودی کاربر", url: null, text }] : [];
  urls.forEach((url, position) => {
    const outcome = extracted[position];
    if (outcome?.status === "fulfilled") {
      entries.push({ label: outcome.value.title || url, url, text: outcome.value.text });
    } else {
      const reason = outcome?.reason instanceof Error ? outcome.reason.message : "خواندن این لینک ناموفق بود.";
      entries.push({ label: url, url, text: null, error: reason });
    }
  });

  const readable = entries.filter((entry): entry is ReadableEntry => entry.text !== null);
  if (readable.length === 0) {
    return jsonError("هیچ منبعی خوانده نشد. لینک‌ها را بررسی کنید.", 400, {
      sources: sourceStatuses(entries),
    });
  }

  const combined = readable
    .map((entry, position) => `== منبع ${position + 1} ==\n${entry.label}\n${entry.text}`)
    .join("\n\n");
  const promptTitle = title || readable[0]?.label || "بازنویسی ترکیبی";

  let result: Awaited<ReturnType<typeof runRewrite>>;
  try {
    result = await runRewrite({ text: combined, title: promptTitle });
  } catch (error) {
    const message = aiErrorMessage(error);
    await writeLog("ERROR", `rewrite: manual failed - ${message}`);
    return jsonError(message, 502, { sources: sourceStatuses(entries) });
  }

  const gate = checkRewrite(result.text, combined);
  await writeLog(
    gate.passed ? "INFO" : "WARN",
    `rewrite: manual sources=${readable.length} provider=${result.provider} model=${result.model} gate=${
      gate.passed ? "pass" : "warn"
    }`,
  );

  return NextResponse.json({
    rewrite: result.text,
    provider: result.provider,
    model: result.model,
    gate,
    sources: sourceStatuses(entries),
  });
}
