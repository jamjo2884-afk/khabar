import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRewrite, gateSummary } from "@/lib/verify";
import { writeLog } from "@/lib/logs";
import { jsonError, readJsonObject, textField } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;

  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const status = textField(body, "status");
  const force = body.force === true;

  if (status !== "APPROVED" && status !== "REJECTED") {
    return jsonError("وضعیت باید تأیید یا رد باشد.", 400);
  }

  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) return jsonError("مقاله پیدا نشد.", 404);

  if (status === "APPROVED") {
    if (!article.rewrite || article.rewrite.trim().length === 0) {
      return jsonError("مقاله بازنویسی‌شده متن خروجی ندارد.", 400);
    }

    const gate = checkRewrite(article.rewrite, article.rawText);
    if (!gate.passed && !force) {
      await writeLog("WARN", `status: blocked approve ${article.id} - ${gateSummary(gate)}`);
      return jsonError(`دروازه تأیید جلوی تأیید را گرفت: ${gateSummary(gate)}`, 422, { gate });
    }
  }

  const updated = await prisma.article.update({ where: { id }, data: { status } });
  await writeLog("INFO", `status: ${id} -> ${status}${force ? " (forced)" : ""}`);

  return NextResponse.json({ id: updated.id, status: updated.status });
}
