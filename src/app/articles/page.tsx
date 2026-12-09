import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { toArticleRow } from "@/lib/dto";
import { ARTICLE_STATUSES, STATUS_LABELS, isArticleStatus } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import TabLink from "@/components/TabLink";
import Icon from "@/components/Icon";
import ArticlesList from "./ArticlesList";

export const dynamic = "force-dynamic";

interface ArticlesPageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function ArticlesPage({ searchParams }: ArticlesPageProps) {
  const { status } = await searchParams;
  const filter = status && isArticleStatus(status) ? status : null;

  const articles = await prisma.article.findMany({
    where: filter ? { status: filter } : {},
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { feed: { select: { title: true } } },
  });

  const rows = articles.map(toArticleRow);

  return (
    <div className="space-y-5">
      <PageHeader
        title="مقاله‌ها"
        description="مقاله‌های جدید را بازنویسی کنید و خروجی را ببینید. ۱۰۰ مقاله آخر نمایش داده می‌شود."
        actions={
          <a href="/api/admin/export" className="btn btn-secondary">
            <Icon name="download" />
            دریافت تأییدشده‌ها (JSON)
          </a>
        }
      />

      <div className="flex flex-wrap items-center gap-1">
        <TabLink href="/articles" active={filter === null}>
          همه
        </TabLink>
        {ARTICLE_STATUSES.map((item) => (
          <TabLink key={item} href={`/articles?status=${item}`} active={filter === item}>
            {STATUS_LABELS[item]}
          </TabLink>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon="info"
          title="مقاله‌ای با این وضعیت نیست"
          description="از صفحه خوراک‌ها همگام‌سازی را بزنید تا مقاله‌های تازه ثبت شوند."
          action={
            <Link href="/feeds" className="btn btn-primary">
              رفتن به خوراک‌ها
            </Link>
          }
        />
      ) : (
        <ArticlesList articles={rows} />
      )}
    </div>
  );
}
