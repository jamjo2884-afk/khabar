import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatJalaliDateTime } from "@/lib/date";
import { toVersionDTO } from "@/lib/versions";
import { restoreVersion } from "@/lib/version-store";
import { readJsonObject, textField, jsonError } from "@/lib/api";
import { gateFor } from "@/lib/verify";
import { writeLog } from "@/lib/logs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const article = await prisma.article.findUnique({
    where: { id },
    select: { id: true, rewrite: true },
  });
  if (!article) return jsonError("مقاله پیدا نشد.", 404);

  const versions = await prisma.rewriteVersion.findMany({
    where: { articleId: id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    id,
    versions: versions.map((version) => toVersionDTO(version, article.rewrite, formatJalaliDateTime)),
  });
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const body = (await readJsonObject(request)) ?? {};
  const versionId = textField(body, "versionId");

  if (!versionId) return jsonError("شناسه نسخه معتبر نیست.", 400);

  const article = await prisma.article.findUnique({
    where: { id },
    select: { id: true, rawText: true, rewrite: true },
  });
  if (!article) return jsonError("مقاله پیدا نشد.", 404);

  const version = await prisma.rewriteVersion.findUnique({ where: { id: versionId } });
  if (!version || version.articleId !== id) return jsonError("نسخه پیدا نشد.", 404);

  const restored = await restoreVersion(id, versionId);
  if (!restored) return jsonError("برگرداندن نسخه ناموفق بود.", 409);

  await writeLog("INFO", `versions: restored ${id} version=${versionId}`);

  const gate = gateFor({
    rewrite: restored.rewrite,
    rawText: article.rawText,
    gateJson: restored.gateJson,
  });

  return NextResponse.json({ id, gate, rewrite: restored.rewrite });
}
