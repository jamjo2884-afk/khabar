import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { toArticleRow } from "@/lib/dto";
import { ARTICLE_STATUSES, STATUS_LABELS, isArticleStatus } from "@/lib/types";
import { ARTICLE_TYPES } from "@/lib/classify";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import TabLink from "@/components/TabLink";
import Icon from "@/components/Icon";
import { NO_TOPIC, topicColor, topicFilterValue } from "@/lib/topics";
import ArticlesList from "./ArticlesList";

export const dynamic = "force-dynamic";

interface ArticlesPageProps {
  searchParams: Promise<{ status?: string; topic?: string; type?: string }>;
}

export default async function ArticlesPage({ searchParams }: ArticlesPageProps) {
  const { status, topic, type } = await searchParams;
  const filter = status && isArticleStatus(status) ? status : null;
  const topicFilter = topicFilterValue(topic?.trim() ? topic.trim() : null);
  const typeFilter = type && (ARTICLE_TYPES as readonly string[]).includes(type) ? type : null;

  const where: { status?: string; topic?: string | null; type?: string | null } = {};
  if (filter) where.status = filter;
  if (topicFilter) where.topic = topicFilter === NO_TOPIC ? null : topicFilter;
  if (typeFilter) where.type = typeFilter === "نامشخص" ? null : typeFilter;

  const [articles, topicRows, noTopicCount] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 100,
            include: {
        feed: { select: { title: true } },
        mergedFrom: {
          include: {
            sourceArticle: {
              select: { id: true, title: true, url: true, feed: { select: { title: true } } },
            },
          },
        },
        mergedInto: { select: { mergedArticleId: true } },
      },
    }),
    prisma.article.groupBy({
      by: ["topic"],
      where: { topic: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { topic: "desc" } },
      take: 12,
    }),
    prisma.article.count({ where: { topic: null } }),
  ]);

  const rows = articles.map(toArticleRow);
  const topics = topicRows
    .filter((row) => row.topic)
    .map((row) => ({ name: row.topic as string, count: row._count._all }));

  function hrefFor(next: { status?: string | null; topic?: string | null; type?: string | null }): string {
    const params = new URLSearchParams();
    const nextStatus = next.status !== undefined ? next.status : filter;
    const nextTopic = next.topic !== undefined ? next.topic : topicFilter;
    const nextType = next.type !== undefined ? next.type : typeFilter;
    if (nextStatus) params.set("status", nextStatus);
    if (nextTopic) params.set("topic", nextTopic);
    if (nextType) params.set("type", nextType);
    const query = params.toString();
    return query ? `/articles?${query}` : "/articles";
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="خبرها"
        description="خبرهای جدید را بازنویسی کنید و خروجی را ببینید. ۱۰۰ خبر آخر نمایش داده می‌شود."
        actions={
          <a href="/api/admin/export" className="btn btn-secondary">
            <Icon name="download" />
            دریافت تأییدشده‌ها (JSON)
          </a>
        }
      />

      <div className="flex flex-wrap items-center gap-1">
        <TabLink href={hrefFor({ status: null })} active={filter === null}>
          همه
        </TabLink>
        {ARTICLE_STATUSES.map((item) => (
          <TabLink key={item} href={hrefFor({ status: item })} active={filter === item}>
            {STATUS_LABELS[item]}
          </TabLink>
        ))}
      </div>

      {topics.length > 0 || noTopicCount > 0 ? (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-xs font-medium text-slate-500">دسته‌بندی:</span>
          <TabLink href={hrefFor({ topic: null })} active={topicFilter === null}>
            همه دسته‌ها
          </TabLink>
          {topics.map((item) => (
            <TabLink
              key={item.name}
              href={hrefFor({ topic: item.name })}
              active={topicFilter === item.name}
              className={topicColor(item.name)}
            >
              {item.name} ({item.count})
            </TabLink>
          ))}
          {noTopicCount > 0 ? (
            <TabLink
              href={hrefFor({ topic: NO_TOPIC })}
              active={topicFilter === NO_TOPIC}
              className={topicColor(NO_TOPIC)}
            >
              {NO_TOPIC} ({noTopicCount})
            </TabLink>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-1">
        <span className="text-xs font-medium text-slate-500">نوع:</span>
        <TabLink href={hrefFor({ type: null })} active={typeFilter === null}>
          همه نوع‌ها
        </TabLink>
        {ARTICLE_TYPES.map((item) => (
          <TabLink key={item} href={hrefFor({ type: item })} active={typeFilter === item}>
            {item}
          </TabLink>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon="info"
          title="خبری با این فیلتر نیست"
          description="از صفحه خوراک‌ها همگام‌سازی را بزنید تا خبرهای تازه ثبت شوند."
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
