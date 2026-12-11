import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aiErrorMessage, loadAIConfig, createProvider } from "@/lib/ai-providers";
import {
  applyHeadlineSuggestion,
  composeHeadlinePrompt,
  parseHeadlineSuggestions,
  type HeadlineSuggestion,
} from "@/lib/headlines";
import { checkRewrite } from "@/lib/verify";
import { archiveCurrentRewrite } from "@/lib/version-store";
import { readJsonObject, textField, jsonError } from "@/lib/api";
import { writeLog } from "@/lib/logs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function readSuggestion(body: Record<string, unknown>): HeadlineSuggestion | null {
  const apply = body.apply;
  if (typeof apply !== "object" || apply === null || Array.isArray(apply)) return null;
  const record = apply as Record<string, unknown>;
  const title = textField(record, "title");
  const lead = textField(record, "lead");
  if (!title || !lead) return null;
  return { title: title.slice(0, 300), lead: lead.slice(0, 1000) };
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;

  const body = (await readJsonObject(request)) ?? {};
  const apply = readSuggestion(body);

  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) return jsonError("مقاله پیدا نشد.", 404);

  const rewrite = article.rewrite?.trim() ?? "";
  if (rewrite.length === 0) return jsonError("مقاله هنوز خروجی بازنویسی ندارد.", 400);

  if (apply) {
    const nextRewrite = applyHeadlineSuggestion(rewrite, apply);
    if (nextRewrite === rewrite) return jsonError("پیشنهاد معتبر نیست یا تغییری ایجاد نکرد.", 400);

    const gate = checkRewrite(nextRewrite, article.rawText);
    await archiveCurrentRewrite(id, "headlines");
    await prisma.article.update({
      where: { id },
      data: {
        rewrite: nextRewrite,
        gatePassed: gate.passed,
        gateJson: JSON.stringify(gate),
      },
    });
    await writeLog(
      gate.passed ? "INFO" : "WARN",
      `headlines: applied ${id} gate=${gate.passed ? "pass" : "warn"}`,
    );
    return NextResponse.json({ id, gate, rewrite: nextRewrite });
  }

  const sourceText = rewrite;
  const prompt = composeHeadlinePrompt({ text: sourceText, title: article.title });

  let raw: string;
  try {
    const config = await loadAIConfig();
    const provider = createProvider(config);
    raw = await provider.rewrite(prompt);
  } catch (error) {
    const message = aiErrorMessage(error);
    await writeLog("ERROR", `headlines: failed ${id} - ${message}`);
    return jsonError(message, 502);
  }

  const suggestions = parseHeadlineSuggestions(raw);
  if (suggestions.length === 0) {
    await writeLog("ERROR", `headlines: unusable response ${id}`);
    return jsonError("مدل پیشنهاد قابل استفاده‌ای نداد. دوباره تلاش کنید.", 502);
  }

  await writeLog("INFO", `headlines: generated ${suggestions.length} suggestions for ${id}`);
  return NextResponse.json({ id, suggestions });
}
