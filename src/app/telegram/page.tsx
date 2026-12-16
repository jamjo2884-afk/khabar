import { prisma } from "@/lib/prisma";
import { typeLabelFromString } from "@/lib/classify";
import { formatJalaliDateTime } from "@/lib/date";
import { toTelegramTexts } from "@/lib/telegram";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import TelegramList from "./TelegramList";

export const dynamic = "force-dynamic";

export default async function TelegramPage() {
  const articles = await prisma.article.findMany({
    where: { status: "APPROVED" },
    orderBy: { updatedAt: "desc" },
    include: { feed: { select: { title: true } } },
  });

  const items = articles.map((article) => {
    const texts = toTelegramTexts({
      title: article.title,
      url: article.url,
      rewrite: article.rewrite,
      feedTitle: article.feed?.title ?? null,
    });
    return {
      id: article.id,
      oneLine: texts.oneLine,
      simpleText: texts.simpleText,
      topic: article.topic,
      typeLabel: typeLabelFromString(article.type),
      feedTitle: article.feed?.title ?? null,
      updatedAtLabel: formatJalaliDateTime(article.updatedAt),
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="خروجی برای تلگرام"
        description="خبرهای تأییدشده را به دو شکل می‌بینید: تک‌خطی (یک خط خلاصه) و ساده (پاراگراف‌های کوتاه و روان). هر شکل را با یک کلیک کپی کنید."
        actions={
          <span className="badge bg-sky-50 text-sky-700">{items.length} خبر آماده</span>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon="info"
          title="هنوز خبری تأیید نشده است"
          description="خبرها را در صف بررسی تأیید کنید تا اینجا به شکل تلگرامی آماده شود."
        />
      ) : (
        <TelegramList items={items} />
      )}
    </div>
  );
}
