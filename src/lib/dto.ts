import type { Article, Feed } from "@prisma/client";
import { formatJalaliDateTime } from "./date";
import { isArticleStatus, type ArticleRowDTO, type FeedDTO, type ReviewItemDTO } from "./types";

export function toFeedDTO(feed: Feed, articleCount: number): FeedDTO {
  return {
    id: feed.id,
    title: feed.title,
    url: feed.url,
    isActive: feed.isActive,
    lastFetchedAt: feed.lastFetchedAt ? feed.lastFetchedAt.toISOString() : null,
    articleCount,
  };
}

export function toArticleRow(article: Article & { feed: { title: string } | null }): ArticleRowDTO {
  return {
    id: article.id,
    title: article.title,
    url: article.url,
    status: isArticleStatus(article.status) ? article.status : "NEW",
    feedTitle: article.feed?.title ?? null,
    rewrite: article.rewrite,
    gatePassed: article.gatePassed,
    updatedAtLabel: formatJalaliDateTime(article.updatedAt),
    topic: article.topic,
    typeLabel: article.type ?? "نامشخص",
    duplicateOf: null,
    duplicateMethod: null,
  };
}

export function toReviewItem(article: Article): ReviewItemDTO {
  return {
    id: article.id,
    title: article.title,
    url: article.url,
    rawText: article.rawText,
    rewrite: article.rewrite,
    model: article.model,
    provider: article.provider,
  };
}
