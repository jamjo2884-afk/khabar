import type { RewriteVersionDTO } from "./types";

const SOURCES = ["rewrite", "headlines", "merge"] as const;
export type RewriteVersionSource = (typeof SOURCES)[number];

export const VERSION_SOURCE_LABELS: Record<RewriteVersionSource, string> = {
  rewrite: "بازنویسی",
  headlines: "تیتر و لید",
  merge: "ترکیب خبرها",
};

export const MAX_VERSIONS = 30;

export type VersionRow = {
  id: string;
  text: string;
  model: string | null;
  provider: string | null;
  gatePassed: boolean | null;
  source: string;
  createdAt: Date;
};

export function toVersionDTO(version: VersionRow, currentRewrite: string | null, formatDate: (value: Date) => string): RewriteVersionDTO {
  const source = (SOURCES as readonly string[]).includes(version.source)
    ? (version.source as RewriteVersionSource)
    : "rewrite";
  return {
    id: version.id,
    text: version.text,
    model: version.model,
    provider: version.provider,
    gatePassed: version.gatePassed,
    source,
    sourceLabel: VERSION_SOURCE_LABELS[source],
    createdAtLabel: formatDate(version.createdAt),
    isCurrent: currentRewrite !== null && currentRewrite.trim() === version.text.trim(),
  };
}
