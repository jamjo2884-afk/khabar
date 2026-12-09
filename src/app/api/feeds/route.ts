import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertHttpUrl } from "@/lib/extract";
import { writeLog } from "@/lib/logs";
import { toFeedDTO } from "@/lib/dto";
import { jsonError, readJsonObject, textField } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const feeds = await prisma.feed.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { articles: true } } },
  });

  return NextResponse.json({ feeds: feeds.map((feed) => toFeedDTO(feed, feed._count.articles)) });
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const rawUrl = textField(body, "url");
  if (!rawUrl) return jsonError("نشانی خوراک را وارد کنید.", 400);

  let parsedUrl: URL;
  try {
    parsedUrl = assertHttpUrl(rawUrl);
  } catch {
    return jsonError("نشانی خوراک معتبر نیست.", 400);
  }

  const url = parsedUrl.toString();
  const existing = await prisma.feed.findUnique({ where: { url } });
  if (existing) return jsonError("این خوراک قبلاً ثبت شده است.", 409);

  const feed = await prisma.feed.create({
    data: { title: textField(body, "title") || parsedUrl.hostname, url },
  });
  await writeLog("INFO", `feed: added ${feed.id} (${url})`);

  return NextResponse.json({ feed: toFeedDTO(feed, 0) }, { status: 201 });
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!id) return jsonError("شناسه خوراک لازم است.", 400);

  const feed = await prisma.feed.findUnique({ where: { id } });
  if (!feed) return jsonError("خوراک پیدا نشد.", 404);

  await prisma.feed.delete({ where: { id } });
  await writeLog("INFO", `feed: deleted ${id}`);

  return NextResponse.json({ ok: true });
}
