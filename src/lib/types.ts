export const ARTICLE_STATUSES = ["NEW", "REWRITTEN", "APPROVED", "REJECTED"] as const;

export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

export function isArticleStatus(value: string): value is ArticleStatus {
  return (ARTICLE_STATUSES as readonly string[]).includes(value);
}

export const STATUS_LABELS: Record<ArticleStatus, string> = {
  NEW: "جدید",
  REWRITTEN: "بازنویسی‌شده",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
};

export interface FeedDTO {
  id: string;
  title: string;
  url: string;
  isActive: boolean;
  lastFetchedAt: string | null;
  articleCount: number;
}

export interface MergedSourceDTO {
  id: string;
  title: string;
  url: string;
  feedTitle: string | null;
}

export interface RewriteVersionDTO {
  id: string;
  text: string;
  model: string | null;
  provider: string | null;
  gatePassed: boolean | null;
  source: "rewrite" | "headlines" | "merge";
  sourceLabel: string;
  createdAtLabel: string;
  isCurrent: boolean;
}

export interface ReviewItemDTO {
  id: string;
  title: string;
  url: string;
  rawText: string;
  rewrite: string | null;
  model: string | null;
  provider: string | null;
  isMerged: boolean;
  mergedSources: MergedSourceDTO[];
  versions: RewriteVersionDTO[];
}

export interface HeadlineSuggestionDTO {
  title: string;
  lead: string;
}

export interface ArticleRowDTO {
  id: string;
  title: string;
  url: string;
  status: ArticleStatus;
  feedTitle: string | null;
  rewrite: string | null;
  gatePassed: boolean | null;
  updatedAtLabel: string;
  topic: string | null;
  topicManual: boolean;
  typeLabel: string;
  duplicateOf: string | null;
  duplicateMethod: "exact" | "title" | null;
  isMerged: boolean;
  mergedSourceCount: number;
  mergedSourceTitles: string[];
  alreadyMergedIntoId: string | null;
}

export interface GateResultDTO {
  passed: boolean;
  unsupportedSentences: string[];
  unsupportedNumbers: string[];
  checkedSentences: number;
}

export interface ProviderInfo {
  id: string;
  label: string;
  defaultModel: string;
  needsBaseUrl: boolean;
}
