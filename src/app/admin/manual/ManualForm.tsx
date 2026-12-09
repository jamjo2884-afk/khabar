"use client";

import { useState } from "react";
import { apiPost } from "@/lib/client";
import { gateSummary } from "@/lib/verify";
import Icon from "@/components/Icon";
import TextField from "@/components/TextField";
import type { GateResultDTO } from "@/lib/types";

const MAX_URLS = 10;

interface SourceStatus {
  label: string;
  ok: boolean;
  error?: string;
}

interface ManualResponse {
  rewrite?: string;
  provider?: string;
  model?: string;
  gate?: GateResultDTO;
  sources?: SourceStatus[];
  error?: string;
}

export default function ManualForm() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [urls, setUrls] = useState<string[]>([""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ManualResponse | null>(null);
  const [copied, setCopied] = useState(false);

  function updateUrl(index: number, value: string) {
    setUrls((current) => current.map((item, position) => (position === index ? value : item)));
  }

  function addUrl() {
    setUrls((current) => (current.length >= MAX_URLS ? current : [...current, ""]));
  }

  function removeUrl(index: number) {
    setUrls((current) => (current.length === 1 ? [""] : current.filter((_, position) => position !== index)));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCopied(false);
    setResult(null);

    const cleanUrls = urls.map((item) => item.trim()).filter((item) => item.length > 0);

    if (!text.trim() && cleanUrls.length === 0) {
      setError("متن یا حداقل یک لینک وارد کنید.");
      return;
    }

    if (cleanUrls.length > MAX_URLS) {
      setError(`حداکثر ${MAX_URLS} لینک مجاز است.`);
      return;
    }

    setBusy(true);
    const response = await apiPost<ManualResponse>("/api/admin/manual-rewrite", {
      title: title.trim(),
      text: text.trim(),
      urls: cleanUrls,
    });
    setBusy(false);

    if (!response.ok || !response.data) {
      setError(response.data?.error ?? "بازنویسی ناموفق بود.");
      if (response.data?.sources) setResult(response.data);
      return;
    }

    setResult(response.data);
  }

  async function handleCopy() {
    if (!result?.rewrite) return;
    try {
      await navigator.clipboard.writeText(result.rewrite);
      setCopied(true);
    } catch {
      setError("کپی متن ناموفق بود. متن را دستی انتخاب کنید.");
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="card card-pad space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">منبع</h2>
          <p className="mt-1 text-xs text-slate-500">یک متن آزاد یا چند لینک بدهید. خروجی یک متن واحد است.</p>
        </div>

        <TextField id="manual-title" label="عنوان" value={title} onChange={setTitle} placeholder="عنوان خروجی" />

        <TextField
          id="manual-text"
          label="متن"
          value={text}
          onChange={setText}
          placeholder="متن منبع را اینجا بگذارید."
          multiline
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="label mb-0">لینک‌ها (حداکثر {MAX_URLS})</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addUrl} disabled={urls.length >= MAX_URLS}>
              <Icon name="plus" className="h-3.5 w-3.5" />
              افزودن لینک
            </button>
          </div>

          {urls.map((url, index) => (
            <div key={index} className="flex gap-2">
              <input
                className="field"
                value={url}
                onChange={(event) => updateUrl(index, event.target.value)}
                placeholder="https://example.com/news/1"
                dir="ltr"
                aria-label={`لینک ${index + 1}`}
              />
              <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => removeUrl(index)}>
                <Icon name="close" className="h-3.5 w-3.5" />
                حذف
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            <Icon name="sync" />
            {busy ? "در حال بازنویسی…" : "بازنویسی"}
          </button>
          <span className="text-xs text-slate-400">خروجی فقط با یک بار فراخوانی مدل ساخته می‌شود.</span>
        </div>

        {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      </form>

      {result?.sources && result.sources.length > 0 ? (
        <section className="card card-pad">
          <h2 className="mb-2 text-sm font-bold text-slate-900">منابع</h2>
          <ul className="space-y-1.5 text-xs">
            {result.sources.map((source, index) => (
              <li key={index} className="flex flex-wrap items-center gap-2">
                <span className={source.ok ? "text-emerald-600" : "text-red-500"}>
                  <Icon name={source.ok ? "check" : "close"} className="h-3.5 w-3.5" />
                </span>
                <span className="text-slate-700">{source.label}</span>
                {source.error ? <span className="text-red-500">({source.error})</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {result?.rewrite ? (
        <section className="card card-pad space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">خروجی</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">
                {result.provider ?? "—"} / {result.model ?? "—"}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
                <Icon name="copy" className="h-3.5 w-3.5" />
                {copied ? "کپی شد" : "کپی متن"}
              </button>
            </div>
          </div>

          {result.gate && !result.gate.passed ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
              <p className="font-semibold">دروازه تأیید هشدار داد</p>
              <p className="mt-1 leading-6">{gateSummary(result.gate)}</p>
            </div>
          ) : null}

          <div className="article-text rounded-xl border border-blue-100 bg-blue-50/40 p-4 text-slate-800">
            {result.rewrite}
          </div>
        </section>
      ) : null}
    </div>
  );
}
