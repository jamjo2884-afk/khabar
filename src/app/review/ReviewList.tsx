"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client";
import { gateSummary } from "@/lib/verify";
import Icon from "@/components/Icon";
import type { GateResultDTO, ReviewItemDTO } from "@/lib/types";
import SuggestionsPanel from "./SuggestionsPanel";
import VersionsPanel from "./VersionsPanel";

interface ReviewItem extends ReviewItemDTO {
  gate: GateResultDTO;
  updatedAtLabel: string;
}

interface StatusResponse {
  error?: string;
  gate?: GateResultDTO;
}

function ReviewCard({ item }: { item: ReviewItem }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [liveRewrite, setLiveRewrite] = useState(item.rewrite);
  const [liveGate, setLiveGate] = useState(item.gate);

  async function send(status: "APPROVED" | "REJECTED", force = false) {
    setBusy(true);
    setError("");
    setNotice("");

    const result = await apiPost<StatusResponse>(`/api/admin/articles/${item.id}/status`, {
      status,
      force,
    });

    setBusy(false);

    if (result.ok) {
      setNotice(status === "APPROVED" ? "مقاله تأیید شد." : "مقاله رد شد.");
      router.refresh();
      return;
    }

    setError(result.data?.error ?? "تغییر وضعیت ناموفق بود.");
  }

  const gateFailed = !liveGate.passed;

  return (
    <article className="card card-pad space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold leading-6 text-slate-900">{item.title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <span>
              {item.provider ?? "—"} / {item.model ?? "—"}
            </span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <span>{item.updatedAtLabel}</span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
            >
              متن منبع
              <Icon name="external" className="h-3 w-3" />
            </a>
          </div>
        </div>
        <span className={`badge ${gateFailed ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
          {gateFailed ? "هشدار دروازه تأیید" : "سازگار با منبع"}
        </span>
      </div>

      {item.isMerged ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-900">
          <p className="mb-2 font-semibold">خبر ترکیبی از {item.mergedSources.length} منبع</p>
          <ul className="space-y-1 leading-6">
            {item.mergedSources.map((source) => (
              <li key={source.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium">{source.title}</span>
                <span className="text-blue-500">{source.feedTitle ?? "بدون خوراک"}</span>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                >
                  متن منبع
                  <Icon name="external" className="h-3 w-3" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {gateFailed ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
          <p className="flex items-center gap-1.5 font-semibold">
            <Icon name="warning" className="h-4 w-4" />
            دروازه تأیید این موارد را علامت زد
          </p>
          <p className="mt-1 leading-6">{gateSummary(liveGate)}</p>
          {liveGate.unsupportedSentences.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pr-5 leading-6">
              {liveGate.unsupportedSentences.map((sentence) => (
                <li key={sentence}>{sentence}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 text-[11px] font-semibold text-slate-500">متن منبع</div>
          <div className="article-text panel-muted max-h-72 overflow-y-auto p-3 text-slate-700">{item.rawText}</div>
        </div>
        <div>
          <div className="mb-1.5 text-[11px] font-semibold text-blue-700">خروجی بازنویسی</div>
          <div className="article-text max-h-72 overflow-y-auto rounded-xl border border-blue-100 bg-blue-50/40 p-3 text-slate-800">
            {liveRewrite ?? "خروجی ندارد."}
          </div>
        </div>
      </div>

      <SuggestionsPanel
        articleId={item.id}
        onApplied={(gate, rewrite) => {
          setLiveGate(gate);
          setLiveRewrite(rewrite);
          setNotice("پیشنهاد تیتر و لید اعمال شد.");
          router.refresh();
        }}
      />

      <VersionsPanel
        articleId={item.id}
        versions={item.versions}
        onRestored={(gate, rewrite) => {
          setLiveGate(gate);
          setLiveRewrite(rewrite);
          setNotice("نسخه قبلی برگردانده شد.");
          router.refresh();
        }}
      />

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <button type="button" className="btn btn-success" disabled={busy} onClick={() => send("APPROVED")}>
          <Icon name="check" />
          تأیید
        </button>
        <button
          type="button"
          className="btn btn-danger-ghost"
          disabled={busy}
          onClick={() => {
            if (window.confirm("این مقاله رد شود؟")) void send("REJECTED");
          }}
        >
          <Icon name="close" />
          رد
        </button>
        {gateFailed ? (
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={() => {
              if (window.confirm("با وجود هشدار دروازه تأیید، مقاله تأیید شود؟")) {
                void send("APPROVED", true);
              }
            }}
          >
            تأیید با وجود هشدار
          </button>
        ) : null}
      </div>

      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p> : null}
    </article>
  );
}

export default function ReviewList({ items }: { items: ReviewItem[] }) {
  return (
    <div className="space-y-4">
      {items.map((item) => (
        <ReviewCard key={item.id} item={item} />
      ))}
    </div>
  );
}
