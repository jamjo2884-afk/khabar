"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiDelete, apiPost } from "@/lib/client";
import { formatJalaliDateTime } from "@/lib/date";
import TextField from "@/components/TextField";
import Icon from "@/components/Icon";
import type { FeedDTO } from "@/lib/types";

interface FeedsClientProps {
  initialFeeds: FeedDTO[];
}

interface SyncResponse {
  created?: number;
  feeds?: Array<{ error?: string }>;
  error?: string;
}

export default function FeedsClient({ initialFeeds: feeds }: FeedsClientProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<"" | "add" | "sync" | "delete">("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!url.trim()) {
      setError("نشانی خوراک را وارد کنید.");
      return;
    }

    setBusy("add");
    const result = await apiPost<{ feed?: FeedDTO; error?: string }>("/api/feeds", {
      title: title.trim(),
      url: url.trim(),
    });
    setBusy("");

    if (!result.ok) {
      setError(result.data?.error ?? "افزودن خوراک ناموفق بود.");
      return;
    }

    setTitle("");
    setUrl("");
    setNotice("خوراک اضافه شد.");
    router.refresh();
  }

  async function handleSync() {
    setError("");
    setNotice("");
    setBusy("sync");

    const result = await apiPost<SyncResponse>("/api/feeds/sync", {});
    setBusy("");

    if (!result.ok) {
      setError(result.data?.error ?? "همگام‌سازی ناموفق بود.");
      return;
    }

    const created = result.data?.created ?? 0;
    const failedFeeds = (result.data?.feeds ?? []).filter((item) => item.error);
    setNotice(
      `همگام‌سازی تمام شد. ${created} مقاله جدید ذخیره شد.${
        failedFeeds.length > 0 ? ` ${failedFeeds.length} خوراک خطا داد.` : ""
      }`,
    );
    router.refresh();
  }

  async function handleDelete(feed: FeedDTO) {
    if (!window.confirm(`خوراک «${feed.title}» حذف شود؟`)) return;

    setError("");
    setNotice("");
    setBusy("delete");
    setDeletingId(feed.id);

    const result = await apiDelete<{ ok?: boolean; error?: string }>(
      `/api/feeds?id=${encodeURIComponent(feed.id)}`,
    );
    setBusy("");
    setDeletingId(null);

    if (!result.ok) {
      setError(result.data?.error ?? "حذف خوراک ناموفق بود.");
      return;
    }

    setNotice("خوراک حذف شد.");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <section className="card card-pad space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">افزودن خوراک</h2>
          <p className="mt-1 text-xs text-slate-500">نشانی RSS یا Atom را وارد کنید.</p>
        </div>

        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              id="feed-title"
              label="عنوان (اختیاری)"
              value={title}
              onChange={setTitle}
              placeholder="مثلاً خبرگزاری نمونه"
            />
            <TextField
              id="feed-url"
              label="نشانی RSS"
              value={url}
              onChange={setUrl}
              placeholder="https://example.com/rss"
              dir="ltr"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary" disabled={busy !== ""}>
              <Icon name="plus" />
              {busy === "add" ? "در حال افزودن…" : "افزودن خوراک"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleSync} disabled={busy !== ""}>
              <Icon name="sync" />
              {busy === "sync" ? "در حال همگام‌سازی…" : "همگام‌سازی همه"}
            </button>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}
          {notice ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>
          ) : null}
        </form>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-slate-900">خوراک‌های ثبت‌شده</h2>
          <span className="text-xs text-slate-400">{feeds.length} مورد</span>
        </div>

        {feeds.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">هنوز خوراکی اضافه نشده است.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {feeds.map((feed) => (
              <li key={feed.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                    {feed.title.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-800">{feed.title}</div>
                    <div className="truncate text-xs text-slate-400" dir="ltr">
                      {feed.url}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {feed.articleCount} مقاله · آخرین همگام‌سازی: {formatJalaliDateTime(feed.lastFetchedAt)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => handleDelete(feed)}
                  disabled={busy !== "" || deletingId === feed.id}
                >
                  <Icon name="trash" className="h-3.5 w-3.5" />
                  {deletingId === feed.id ? "در حال حذف…" : "حذف"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
