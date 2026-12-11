import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aiErrorMessage, runRewrite } from "@/lib/ai-providers";
import { checkRewrite } from "@/lib/verify";
import { getRewriteBudget } from "@/lib/settings";
import { archiveCurrentRewrite } from "@/lib/version-store";
import { writeLog } from "@/lib/logs";
import { jsonError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) return jsonError("مقاله پیدا نشد.", 404);
  if (article.rawText.trim().length === 0) return jsonError("متن خام مقاله خالی است.", 400);

  const budget = await getRewriteBudget();
  if (budget.exceeded) {
    return jsonError(`سقف بازنویسی روزانه (${budget.limit} مورد) پر شده است.`, 429, {
      limit: budget.limit,
      used: budget.used,
    });
  }

  let result: Awaited<ReturnType<typeof runRewrite>>;
  try {
    result = await runRewrite({ text: article.rawText, title: article.title });
  } catch (error) {
    const message = aiErrorMessage(error);
    await writeLog("ERROR", `rewrite: failed ${article.id} - ${message}`);
    return jsonError(message, 502);
  }

  const gate = checkRewrite(result.text, article.rawText);

  await archiveCurrentRewrite(id, "rewrite");

  const updated = await prisma.article.update({
    where: { id },
    data: {
      rewrite: result.text,
      model: result.model,
      provider: result.provider,
      status: "REWRITTEN",
      gatePassed: gate.passed,
      gateJson: JSON.stringify(gate),
    },
  });

  await writeLog(
    gate.passed ? "INFO" : "WARN",
    `rewrite: ${id} provider=${result.provider} model=${result.model} gate=${gate.passed ? "pass" : "warn"}`,
  );

  return NextResponse.json({ id: updated.id, status: updated.status, gate });
}
