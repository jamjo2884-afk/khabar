import { prisma } from "@/lib/prisma";
import { toReviewItem } from "@/lib/dto";
import { formatJalaliDateTime } from "@/lib/date";
import { gateFor } from "@/lib/verify";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import TabLink from "@/components/TabLink";
import ReviewList from "./ReviewList";

export const dynamic = "force-dynamic";

interface ReviewPageProps {
  searchParams: Promise<{ filter?: string }>;
}

export default async function ReviewPage({ searchParams }: ReviewPageProps) {
  const { filter } = await searchParams;
  const warningsOnly = filter === "warnings";

  const articles = await prisma.article.findMany({
    where: warningsOnly
      ? { status: "REWRITTEN", OR: [{ gatePassed: false }, { gatePassed: null }] }
      : { status: "REWRITTEN" },
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      mergedFrom: {
        include: {
          sourceArticle: {
            select: { id: true, title: true, url: true, feed: { select: { title: true } } },
          },
        },
      },
      mergedInto: { select: { mergedArticleId: true } },
      rewriteVersions: { orderBy: { createdAt: "desc" } },
    },
  });

  const items = articles.map((article) => ({
    ...toReviewItem(article),
    gate: gateFor(article),
    updatedAtLabel: formatJalaliDateTime(article.updatedAt),
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="صف بررسی"
        description="خروجی مدل را با متن منبع مقایسه کنید. دروازه تأیید جمله‌ها و اعداد بدون پشتوانه را علامت می‌زند."
        actions={
          <span className="badge bg-amber-50 text-amber-700">{items.length} مقاله در انتظار بررسی</span>
        }
      />

      <div className="flex flex-wrap items-center gap-1">
        <TabLink href="/review" active={!warningsOnly}>
          همه
        </TabLink>
        <TabLink href="/review?filter=warnings" active={warningsOnly}>
          فقط هشداردار
        </TabLink>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon="check"
          title={warningsOnly ? "مقاله‌ای با هشدار دروازه نیست" : "صف بررسی خالی است"}
          description="مقاله‌های بازنویسی‌شده اینجا برای تأیید یا رد نشان داده می‌شوند."
        />
      ) : (
        <ReviewList items={items} />
      )}
    </div>
  );
}
