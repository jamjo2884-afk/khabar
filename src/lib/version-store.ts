import { prisma } from "./prisma";
import type { Prisma, PrismaClient } from "@prisma/client";
import { checkRewrite } from "./verify";
import { MAX_VERSIONS, type RewriteVersionSource } from "./versions";

type Db = PrismaClient | Prisma.TransactionClient;

type ArticleText = {
  rewrite: string | null;
  model: string | null;
  provider: string | null;
  gatePassed: boolean | null;
  gateJson: string | null;
};

async function saveSnapshot(db: Db, articleId: string, a: ArticleText, source: RewriteVersionSource) {
  const text = a.rewrite?.trim() ?? "";
  if (!text) return;
  await db.rewriteVersion.create({
    data: {
      articleId, text,
      model: a.model, provider: a.provider,
      gatePassed: a.gatePassed, gateJson: a.gateJson,
      source,
    },
  });
  const old = await db.rewriteVersion.findMany({
    where: { articleId }, orderBy: { createdAt: "desc" }, skip: MAX_VERSIONS, select: { id: true },
  });
  if (old.length) await db.rewriteVersion.deleteMany({ where: { id: { in: old.map((v) => v.id) } } });
}

/** متن فعلی را قبل از جایگزینی ذخیره می‌کند. */
export async function archiveCurrentRewrite(articleId: string, source: RewriteVersionSource): Promise<boolean> {
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    select: { rewrite: true, model: true, provider: true, gatePassed: true, gateJson: true },
  });
  if (!article) return false;
  await saveSnapshot(prisma, articleId, article, source);
  return true;
}

/** یک نسخه را متن فعلی می‌کند؛ متن پیش از برگشت را هم نگه می‌دارد. */
export async function restoreVersion(articleId: string, versionId: string) {
  return prisma.$transaction(async (tx) => {
    const version = await tx.rewriteVersion.findUnique({ where: { id: versionId } });
    if (!version || version.articleId !== articleId) return null;
    const article = await tx.article.findUnique({
      where: { id: articleId },
      select: { rewrite: true, model: true, provider: true, gatePassed: true, gateJson: true, rawText: true },
    });
    if (!article) return null;

    await saveSnapshot(tx, articleId, article, "rewrite");

    const gate = checkRewrite(version.text, article.rawText);
    const gatePassed = version.gatePassed ?? gate.passed;
    const gateJson = version.gateJson ?? JSON.stringify(gate);
    await tx.article.update({
      where: { id: articleId },
      data: { rewrite: version.text, model: version.model, provider: version.provider, gatePassed, gateJson },
    });
    return { rewrite: version.text, gatePassed, gateJson };
  });
}
