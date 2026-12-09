import { prisma } from "@/lib/prisma";
import type { FeedDTO } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import FeedsClient from "./FeedsClient";

export const dynamic = "force-dynamic";

export default async function FeedsPage() {
  const feeds = await prisma.feed.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { articles: true } } },
  });

  const data: FeedDTO[] = feeds.map((feed) => ({
    id: feed.id,
    title: feed.title,
    url: feed.url,
    isActive: feed.isActive,
    lastFetchedAt: feed.lastFetchedAt ? feed.lastFetchedAt.toISOString() : null,
    articleCount: feed._count.articles,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="خوراک‌های خبری"
        description="نشانی RSS را اضافه کنید. همگام‌سازی، مقاله‌های جدید را می‌خواند و متن کامل آن‌ها را ذخیره می‌کند."
      />
      <FeedsClient initialFeeds={data} />
    </div>
  );
}
