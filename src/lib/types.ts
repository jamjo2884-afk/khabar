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

export interface ReviewItemDTO {
  id: string;
  title: string;
  url: string;
  rawText: string;
  rewrite: string | null;
  model: string | null;
  provider: string | null;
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
  typeLabel: string;
  duplicateOf: string | null;
  duplicateMethod: "exact" | "title" | null;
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
