import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aiErrorMessage, createProvider, loadAIConfig, promptParts } from "@/lib/ai-providers";
import { composeMergePrompt } from "@/lib/prompt";
import { checkRewrite } from "@/lib/verify";
import {
  cleanMergeIds,
  mergedSourceBlocks,
  mergeValidationError,
  mergedTitleFor,
  mergedUrlFor,
  orderMergeSources,
} from "@/lib/merge";
import { getRewriteBudget } from "@/lib/settings";
import { writeLog } from "@/lib/logs";
import { jsonError, readJsonObject } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const ids = cleanMergeIds(body.ids);
  if (ids.length < 2) return jsonError("برای ترکیب دست‌کم دو خبر انتخاب کنید.", 400);

  const budget = await getRewriteBudget();
  if (budget.exceeded) {
    return jsonError(`سقف بازنویسی روزانه (${budget.limit} مورد) پر شده است.`, 429, {
      limit: budget.limit,
      used: budget.used,
    });
  }

  const found = await prisma.article.findMany({
    where: { id: { in: ids } },
    include: { mergedInto: { select: { mergedArticleId: true } } },
  });
  const sources = orderMergeSources(found, ids);

  const validationError = mergeValidationError({
    ids,
    foundCount: sources.length,
    anyAlreadyMerged: sources.some((source) => source.mergedInto !== null),
    anyEmptyText: sources.some((source) => source.rawText.trim().length === 0),
  });
  if (validationError) return jsonError(validationError, 400);

  const blocks = mergedSourceBlocks(sources);

  let rewriteText: string;
  let providerId: string;
  let modelName: string;
  try {
    const config = await loadAIConfig();
    const provider = createProvider(config);
    const prompt = composeMergePrompt(blocks, await promptParts());
    rewriteText = await provider.rewrite(prompt);
    providerId = config.provider;
    modelName = config.model;
  } catch (error) {
    const message = aiErrorMessage(error);
    await writeLog("ERROR", `merge: failed ids=${ids.join(",")} - ${message}`);
    return jsonError(message, 502);
  }

  const gate = checkRewrite(rewriteText, blocks);

  const merged = await prisma.$transaction(async (tx) => {
    const current = await tx.article.create({
      data: {
        feedId: null,
        title: mergedTitleFor(sources),
        url: mergedUrlFor(ids),
        rawText: blocks,
        status: "REWRITTEN",
        topic: sources.find((s) => s.topic)?.topic ?? null,
        type: sources.find((s) => s.type)?.type ?? null,
        rewrite: rewriteText,
        model: modelName,
        provider: providerId,
        gatePassed: gate.passed,
        gateJson: JSON.stringify(gate),
      },
    });

    await tx.mergedSource.createMany({
      data: sources.map((source) => ({
        mergedArticleId: current.id,
        sourceArticleId: source.id,
      })),
    });

    await tx.article.updateMany({
      where: { id: { in: ids } },
      data: { status: "REJECTED" },
    });

    return current;
  });

  await writeLog(
    gate.passed ? "INFO" : "WARN",
    `merge: created ${merged.id} from ${ids.length} sources gate=${gate.passed ? "pass" : "warn"}`,
  );

  return NextResponse.json({
    id: merged.id,
    status: merged.status,
    gate,
    sourceCount: ids.length,
  });
}
