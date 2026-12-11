"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client";
import StatusBadge from "@/components/StatusBadge";
import TopicBadge from "@/components/TopicBadge";
import Icon from "@/components/Icon";
import type { ArticleRowDTO } from "@/lib/types";
import { clusterArticles, TOPICS, type ArticleType } from "@/lib/classify";
import { NO_TOPIC, topicColor } from "@/lib/topics";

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
  const [selected, setSelected] = useState<string[]>([]);
  const [mergeBusy, setMergeBusy] = useState(false);
  const [mergeNotice, setMergeNotice] = useState("");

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

  async function changeTopic(id: string, value: string) {
    setError("");
    const result = await apiPost<{ error?: string }>(`/api/admin/articles/${id}/topic`, { topic: value });
    if (!result.ok) {
      setError(result.data?.error ?? "تغییر دسته ناموفق بود.");
      return;
    }
    router.refresh();
  }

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

  function toggleSelected(id: string) {
    setMergeNotice("");
    setSelected((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  }

  async function mergeSelected() {
    if (selected.length < 2) {
      setError("برای ترکیب دست‌کم دو خبر انتخاب کنید.");
      return;
    }
    if (
      !window.confirm(
        `${selected.length} خبر در یک خبر ترکیبی ادغام می‌شود و متن همه با هم بازنویسی می‌گردد. ادامه می‌دهید؟`,
      )
    ) {
      return;
    }

    setMergeBusy(true);
    setError("");
    setMergeNotice("");

    const result = await apiPost<{ error?: string }>("/api/admin/articles/merge", { ids: selected });
    setMergeBusy(false);

    if (!result.ok) {
      setError(result.data?.error ?? "ترکیب خبرها ناموفق بود.");
      return;
    }

    setSelected([]);
    setMergeNotice("خبر ترکیبی ساخته شد و به صف بررسی رفت.");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      {mergeNotice ? (
        <p className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{mergeNotice}</p>
      ) : null}

      {selected.length > 0 ? (
        <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 shadow-sm">
          <span>
            {selected.length} خبر انتخاب شده است.
          </span>
          <span className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-primary"
              disabled={mergeBusy || selected.length < 2}
              onClick={() => void mergeSelected()}
            >
              <Icon name="sparkle" />
              {mergeBusy ? "در حال ترکیب…" : `ترکیب ${selected.length} خبر`}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={mergeBusy}
              onClick={() => setSelected([])}
            >
              پاک کردن انتخاب
            </button>
          </span>
        </div>
      ) : null}

      {visibleArticles.map((article) => (
        <article key={article.id} className="card card-pad space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <input
                type="checkbox"
                checked={selected.includes(article.id)}
                disabled={mergeBusy || article.alreadyMergedIntoId !== null || article.isMerged}
                onChange={() => toggleSelected(article.id)}
                aria-label="انتخاب برای ترکیب"
                title={
                  article.alreadyMergedIntoId
                    ? "این خبر در یک خبر ترکیبی استفاده شده است."
                    : article.isMerged
                      ? "خبر ترکیبی را نمی‌توان دوباره ترکیب کرد."
                      : "انتخاب برای ترکیب"
                }
                className="mt-1 h-4 w-4 shrink-0 accent-blue-600"
              />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-6 text-slate-900">{article.title}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                  <span>{article.feedTitle ?? "بدون خوراک"}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  <span>{article.updatedAtLabel}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  {article.isMerged ? (
                    <span>خبر ترکیبی</span>
                  ) : (
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                    >
                      متن منبع
                      <Icon name="external" className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {article.isMerged ? (
                <span className="badge bg-blue-50 text-blue-700">ترکیبی از {article.mergedSourceCount} خبر</span>
              ) : null}
              {article.topic ? (
                <TopicBadge topic={article.topic} />
              ) : (
                <span className={`badge ${topicColor(NO_TOPIC)}`}>{NO_TOPIC}</span>
              )}
              <label className="inline-flex items-center gap-1 text-xs text-slate-500">
                {article.topicManual ? "دستهٔ دستی:" : "دسته:"}
                <select
                  value={article.topic ?? NO_TOPIC}
                  onChange={(event) => void changeTopic(article.id, event.target.value)}
                  aria-label="تغییر دستهٔ موضوعی"
                  className={`h-7 rounded-md border border-slate-200 px-1 text-xs font-medium ${topicColor(article.topic ?? NO_TOPIC)}`}
                >
                  <option value={NO_TOPIC}>{NO_TOPIC}</option>
                  {TOPICS.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </label>
              <span className="badge bg-slate-100 text-slate-600">{article.typeLabel}</span>
              {article.gatePassed === false ? (
                <span className="badge bg-amber-50 text-amber-700">هشدار منبع</span>
              ) : null}
              <StatusBadge status={article.status} />
            </div>
          </div>

          {article.alreadyMergedIntoId ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              در یک خبر ترکیبی استفاده شده است.
            </p>
          ) : null}

          {article.isMerged && article.mergedSourceTitles.length > 0 ? (
            <details className="group">
              <summary className="cursor-pointer text-xs font-medium text-blue-700 hover:underline">
                خبرهای منبع ({article.mergedSourceCount})
              </summary>
              <ul className="mt-2 list-disc space-y-1 pr-5 text-xs leading-6 text-slate-600">
                {article.mergedSourceTitles.map((title) => (
                  <li key={title}>{title}</li>
                ))}
              </ul>
            </details>
          ) : null}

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
