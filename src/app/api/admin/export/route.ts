import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const articles = await prisma.article.findMany({
    where: { status: "APPROVED" },
    orderBy: { updatedAt: "desc" },
  });

  const data = articles.map((article) => ({
    title: article.title,
    url: article.url,
    rewrite: article.rewrite,
    provider: article.provider,
    model: article.model,
    updatedAt: article.updatedAt.toISOString(),
  }));

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="approved-articles.json"',
    },
  });
}
