import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { toArticleRow } from "@/lib/dto";
import { ARTICLE_STATUSES, STATUS_LABELS, isArticleStatus } from "@/lib/types";
import { ARTICLE_TYPES } from "@/lib/classify";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import TabLink from "@/components/TabLink";
import Icon from "@/components/Icon";
import ArticlesList from "./ArticlesList";

export const dynamic = "force-dynamic";

interface ArticlesPageProps {
  searchParams: Promise<{ status?: string; topic?: string; type?: string }>;
}

export default async function ArticlesPage({ searchParams }: ArticlesPageProps) {
  const { status, topic, type } = await searchParams;
  const filter = status && isArticleStatus(status) ? status : null;
  const topicFilter = topic?.trim() ? topic.trim() : null;
  const typeFilter = type && (ARTICLE_TYPES as readonly string[]).includes(type) ? type : null;

  const where: { status?: string; topic?: string; type?: string | null } = {};
  if (filter) where.status = filter;
  if (topicFilter) where.topic = topicFilter;
  if (typeFilter) where.type = typeFilter === "نامشخص" ? null : typeFilter;

  const [articles, topicRows] = await Promise.all([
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
  ]);

  const rows = articles.map(toArticleRow);
  const topics = topicRows
    .map((row) => row.topic)
    .filter((value): value is string => Boolean(value));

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
        <TabLink href={hrefFor({ status: null })} active={filter === null}>
          همه
        </TabLink>
        {ARTICLE_STATUSES.map((item) => (
          <TabLink key={item} href={hrefFor({ status: item })} active={filter === item}>
            {STATUS_LABELS[item]}
          </TabLink>
        ))}
      </div>

      {topics.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-xs font-medium text-slate-500">موضوع:</span>
          <TabLink href={hrefFor({ topic: null })} active={topicFilter === null}>
            همه موضوع‌ها
          </TabLink>
          {topics.map((item) => (
            <TabLink key={item} href={hrefFor({ topic: item })} active={topicFilter === item}>
              {item}
            </TabLink>
          ))}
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
          title="مقاله‌ای با این فیلتر نیست"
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
