import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeLog } from "@/lib/logs";
import { jsonError, readJsonObject, textField } from "@/lib/api";
import { NO_TOPIC, isKnownTopic } from "@/lib/topics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;

  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const topic = textField(body, "topic");
  const isClear = topic === NO_TOPIC;
  if (!isClear && !isKnownTopic(topic)) {
    return jsonError("دسته معتبر نیست.", 400);
  }

  const article = await prisma.article.findUnique({ where: { id }, select: { id: true } });
  if (!article) return jsonError("خبر پیدا نشد.", 404);

  const nextTopic = isClear ? null : topic;
  const updated = await prisma.article.update({
    where: { id },
    data: { topic: nextTopic, topicManual: true },
  });

  await writeLog("INFO", `topic: ${id} -> ${nextTopic ?? NO_TOPIC} (manual)`);

  return NextResponse.json({ id: updated.id, topic: updated.topic });
}
