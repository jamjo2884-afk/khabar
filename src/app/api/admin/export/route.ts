import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseChosenHeadline } from "@/lib/headlines";
import { typeLabel } from "@/lib/classify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const articles = await prisma.article.findMany({
    where: { status: "APPROVED" },
    orderBy: { updatedAt: "desc" },
    include: {
      feed: { select: { title: true } },
      mergedFrom: {
        include: {
          sourceArticle: {
            select: { title: true, url: true, feed: { select: { title: true } } },
          },
        },
      },
    },
  });

  const data = articles.map((article) => {
    const headline = parseChosenHeadline(article.rewrite);
    return {
      id: article.id,
      title: article.title,
      url: article.url,
      // تیتر و لید انتخاب‌شده در صف بررسی؛ اگر نبود، null می‌ماند.
      headlineTitle: headline?.title ?? null,
      headlineLead: headline?.lead ?? null,
      topic: article.topic,
      type: typeLabel(article.type === "خبر" || article.type === "گزارش" || article.type === "مصاحبه" || article.type === "تحلیل" ? article.type : null),
      feedTitle: article.feed?.title ?? null,
      rewrite: article.rewrite,
      provider: article.provider,
      model: article.model,
      // منبع‌های ترکیب‌شده، فقط برای خبرهایی که از چند خبر ساخته شده‌اند.
      mergedSources: article.mergedFrom.map((entry) => ({
        title: entry.sourceArticle.title,
        url: entry.sourceArticle.url,
        feedTitle: entry.sourceArticle.feed?.title ?? null,
      })),
      createdAt: article.createdAt.toISOString(),
      updatedAt: article.updatedAt.toISOString(),
    };
  });

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="approved-articles.json"',
    },
  });
}
