"use client";

import { useState } from "react";
import { apiPost } from "@/lib/client";
import type { GateResultDTO } from "@/lib/types";
import Icon from "@/components/Icon";

interface HeadlineSuggestion {
  title: string;
  lead: string;
}

interface GenerateResponse {
  error?: string;
  suggestions?: HeadlineSuggestion[];
}

interface ApplyResponse {
  error?: string;
  gate?: GateResultDTO;
  rewrite?: string;
}

interface SuggestionsPanelProps {
  articleId: string;
  onApplied: (gate: GateResultDTO, rewrite: string) => void;
}

export default function SuggestionsPanel({ articleId, onApplied }: SuggestionsPanelProps) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<HeadlineSuggestion[]>([]);
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setBusy(true);
    setError("");

    const result = await apiPost<GenerateResponse>(`/api/admin/articles/${articleId}/headlines`, {});
    setBusy(false);

    if (!result.ok) {
      setError(result.data?.error ?? "ساخت پیشنهادها ناموفق بود.");
      return;
    }

    const next = result.data?.suggestions ?? [];
    if (next.length === 0) {
      setError("مدل پیشنهاد قابل استفاده‌ای نداد. دوباره تلاش کنید.");
      return;
    }

    setSuggestions(next);
    setSelected(0);
    setOpen(true);
  }

  async function apply() {
    const suggestion = suggestions[selected];
    if (!suggestion) return;

    setBusy(true);
    setError("");

    const result = await apiPost<ApplyResponse>(`/api/admin/articles/${articleId}/headlines`, {
      apply: suggestion,
    });
    setBusy(false);

    if (!result.ok || !result.data?.gate || !result.data.rewrite) {
      setError(result.data?.error ?? "اعمال پیشنهاد ناموفق بود.");
      return;
    }

    onApplied(result.data.gate, result.data.rewrite);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => {
            if (open && suggestions.length > 0) {
              setOpen(false);
            } else {
              void generate();
            }
          }}
        >
          <Icon name="sparkle" />
          {busy ? "در حال ساخت…" : suggestions.length > 0 ? "پیشنهادهای تازه" : "سه پیشنهاد تیتر و لید"}
        </button>
        <span className="text-xs text-slate-400">با مدل تنظیم‌شده؛ یک پیشنهاد انتخاب می‌شود.</span>
      </div>

      {open && suggestions.length > 0 ? (
        <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
          <div className="grid gap-2 md:grid-cols-3">
            {suggestions.map((suggestion, index) => {
              const active = selected === index;
              return (
                <button
                  key={`${index}-${suggestion.title}`}
                  type="button"
                  onClick={() => setSelected(index)}
                  aria-pressed={active}
                  className={`rounded-lg border p-3 text-right transition-colors ${
                    active
                      ? "border-blue-500 bg-white shadow-sm"
                      : "border-blue-100 bg-white/70 hover:border-blue-300"
                  }`}
                >
                  <span className="mb-1 flex items-center justify-between gap-2">
                    <span className="badge bg-blue-50 text-blue-700">پیشنهاد {index + 1}</span>
                    {active ? <span className="text-[11px] font-semibold text-blue-700">انتخاب‌شده</span> : null}
                  </span>
                  <span className="block text-sm font-bold leading-6 text-slate-900">{suggestion.title}</span>
                  <span className="mt-1 block text-xs leading-6 text-slate-600">{suggestion.lead}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void apply()}>
              <Icon name="check" />
              اعمال پیشنهاد {selected + 1}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setSuggestions([]);
              }}
            >
              <Icon name="close" />
              بستن
            </button>
            <span className="text-xs leading-6 text-slate-500">
              تیتر و لید جدید جای تیتر و بند اول خروجی بازنویسی می‌نشیند و دروازه تأیید دوباره بررسی می‌شود.
            </span>
          </div>
        </div>
      ) : null}

      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
