import type { Article, Feed } from "@prisma/client";
import { formatJalaliDateTime } from "./date";
import { toVersionDTO } from "./versions";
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

type ArticleSources = {
  mergedFrom: Array<{ sourceArticle: { id: string; title: string; url: string; feed: { title: string } | null } }>;
  mergedInto: { mergedArticleId: string } | null;
};

export function toArticleRow(
  article: Article & { feed: { title: string } | null } & ArticleSources,
): ArticleRowDTO {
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
    topicManual: article.topicManual,
    typeLabel: article.type ?? "نامشخص",
    duplicateOf: null,
    duplicateMethod: null,
    isMerged: article.mergedFrom.length > 0,
    mergedSourceCount: article.mergedFrom.length,
    mergedSourceTitles: article.mergedFrom.map((e) => e.sourceArticle.title),
    alreadyMergedIntoId: article.mergedInto?.mergedArticleId ?? null,
  };
}

export function toReviewItem(
  article: Article & ArticleSources & {
    rewriteVersions: Array<{
      id: string; text: string; model: string | null; provider: string | null;
      gatePassed: boolean | null; source: string; createdAt: Date;
    }>;
  },
): ReviewItemDTO {
  return {
    id: article.id,
    title: article.title,
    url: article.url,
    rawText: article.rawText,
    rewrite: article.rewrite,
    model: article.model,
    provider: article.provider,
    isMerged: article.mergedFrom.length > 0,
    mergedSources: article.mergedFrom.map((e) => ({
      id: e.sourceArticle.id,
      title: e.sourceArticle.title,
      url: e.sourceArticle.url,
      feedTitle: e.sourceArticle.feed?.title ?? null,
    })),
    versions: article.rewriteVersions.map((v) => toVersionDTO(v, article.rewrite, formatJalaliDateTime)),
  };
}
