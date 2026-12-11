"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client";
import StatusBadge from "@/components/StatusBadge";
import Icon from "@/components/Icon";
import type { ArticleRowDTO } from "@/lib/types";
import { clusterArticles, type ArticleType } from "@/lib/classify";

interface RenderItem extends ArticleRowDTO {
  isPrimary: boolean;
  duplicateCount: number;
}

export default function ArticlesList({ articles }: { articles: ArticleRowDTO[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [expandedClips, setExpandedClips] = useState<Set<string>>(new Set());
  const [ungrouped, setUngrouped] = useState<Set<string>>(new Set());

  const clusters = useMemo(
    () =>
      clusterArticles(
        articles.map((article) => ({
          id: article.id,
          title: article.title,
          topic: article.topic,
          type: article.typeLabel === "نامشخص" ? null : (article.typeLabel as ArticleType),
        })),
      ),
    [articles],
  );

  const clusterById = useMemo(() => {
    const map = new Map<string, { primaryId: string; method: "exact" | "title"; size: number }>();
    for (const cluster of clusters) {
      for (const member of cluster.members) {
        const primary = cluster.members[0];
        if (!primary) continue;
        map.set(member.id, { primaryId: primary.id, method: cluster.method, size: cluster.members.length });
      }
    }
    return map;
  }, [clusters]);

  const visibleArticles = useMemo(() => {
    const items: RenderItem[] = [];
    for (const article of articles) {
      const cluster = clusterById.get(article.id);
      if (!cluster || cluster.size <= 1 || ungrouped.has(cluster.primaryId)) {
        items.push({ ...article, isPrimary: true, duplicateCount: 0 });
        continue;
      }
      if (article.id === cluster.primaryId) {
        items.push({ ...article, isPrimary: true, duplicateCount: cluster.size - 1 });
      } else if (expandedClips.has(cluster.primaryId)) {
        items.push({ ...article, isPrimary: false, duplicateCount: 0 });
      }
    }
    return items;
  }, [articles, clusterById, expandedClips, ungrouped]);

  async function rewrite(id: string) {
    setBusyId(id);
    setError("");

    const result = await apiPost<{ error?: string }>(`/api/admin/articles/${id}/rewrite`, {});
    setBusyId(null);

    if (!result.ok) {
      setError(result.data?.error ?? "بازنویسی ناموفق بود.");
      return;
    }

    router.refresh();
  }

  async function copy(article: ArticleRowDTO) {
    if (!article.rewrite) return;
    try {
      await navigator.clipboard.writeText(article.rewrite);
      setCopiedId(article.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setError("کپی متن ناموفق بود.");
    }
  }

  function toggleExpanded(primaryId: string) {
    setExpandedClips((previous) => {
      const next = new Set(previous);
      if (next.has(primaryId)) next.delete(primaryId);
      else next.add(primaryId);
      return next;
    });
  }

  function ungroup(primaryId: string) {
    setUngrouped((previous) => new Set(previous).add(primaryId));
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      {visibleArticles.map((article) => (
        <article key={article.id} className="card card-pad space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold leading-6 text-slate-900">{article.title}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                <span>{article.feedTitle ?? "بدون خوراک"}</span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span>{article.updatedAtLabel}</span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <a
                  href={article.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                >
                  متن منبع
                  <Icon name="external" className="h-3 w-3" />
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {article.topic ? <span className="badge bg-violet-50 text-violet-700">{article.topic}</span> : null}
              <span className="badge bg-slate-100 text-slate-600">{article.typeLabel}</span>
              {article.gatePassed === false ? (
                <span className="badge bg-amber-50 text-amber-700">هشدار منبع</span>
              ) : null}
              <StatusBadge status={article.status} />
            </div>
          </div>

          {article.duplicateCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">
              <span>
                خبر تکراری ({article.duplicateCount + 1}) — یک نسخه اصلی نمایش داده شده و بقیه زیر همین گروه هستند.
              </span>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  className="font-medium text-blue-700 hover:underline"
                  onClick={() => toggleExpanded(article.id)}
                >
                  {expandedClips.has(article.id) ? "بستن" : "نمایش تکراری‌ها"}
                </button>
                <button
                  type="button"
                  className="font-medium text-blue-700 hover:underline"
                  onClick={() => ungroup(article.id)}
                >
                  جدا کردن
                </button>
              </span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            {article.status === "NEW" ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={busyId !== null}
                onClick={() => void rewrite(article.id)}
              >
                <Icon name="sync" />
                {busyId === article.id ? "در حال بازنویسی…" : "بازنویسی"}
              </button>
            ) : null}

            {article.status === "REWRITTEN" ? (
              <Link href="/review" className="btn btn-secondary">
                رفتن به بررسی
              </Link>
            ) : null}

            {article.rewrite ? (
              <button type="button" className="btn btn-ghost" onClick={() => void copy(article)}>
                <Icon name="copy" />
                {copiedId === article.id ? "کپی شد" : "کپی متن"}
              </button>
            ) : null}
          </div>

          {article.rewrite ? (
            <details className="group">
              <summary className="cursor-pointer text-xs font-medium text-blue-700 hover:underline">
                نمایش خروجی بازنویسی
              </summary>
              <div className="article-text panel-muted mt-2 max-h-60 overflow-y-auto p-3 text-xs text-slate-700">
                {article.rewrite}
              </div>
            </details>
          ) : null}
        </article>
      ))}
    </div>
  );
}
