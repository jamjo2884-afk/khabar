"use client";

import { useState } from "react";
import { apiPost } from "@/lib/client";
import Icon from "@/components/Icon";
import type { GateResultDTO, RewriteVersionDTO } from "@/lib/types";

interface RestoreResponse {
  error?: string;
  gate?: GateResultDTO;
  rewrite?: string;
}

interface VersionsPanelProps {
  articleId: string;
  versions: RewriteVersionDTO[];
  onRestored: (gate: GateResultDTO, rewrite: string) => void;
}

export default function VersionsPanel({ articleId, versions, onRestored }: VersionsPanelProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const pastVersions = versions.filter((version) => !version.isCurrent);

  async function restore(version: RewriteVersionDTO) {
    if (!window.confirm("این نسخه جای متن فعلی می‌نشیند؟ متن فعلی هم به‌عنوان نسخه نگه داشته می‌شود.")) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    const result = await apiPost<RestoreResponse>(`/api/admin/articles/${articleId}/versions`, {
      versionId: version.id,
    });

    setBusy(false);

    if (!result.ok || !result.data?.gate || !result.data.rewrite) {
      setError(result.data?.error ?? "برگرداندن نسخه ناموفق بود.");
      return;
    }

    onRestored(result.data.gate, result.data.rewrite);
    setNotice("نسخه برگردانده شد.");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy || pastVersions.length === 0}
          onClick={() => setOpen((previous) => !previous)}
        >
          <Icon name="sync" />
          نسخه‌های قبلی ({pastVersions.length})
        </button>
        <span className="text-xs text-slate-400">بازنویسی تازه جای قبلی را نمی‌گیرد؛ متن قدیمی اینجا می‌ماند.</span>
      </div>

      {open && pastVersions.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          {pastVersions.map((version) => {
            const expanded = expandedId === version.id;
            const gateFailed = version.gatePassed === false;
            return (
              <div key={version.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="badge bg-slate-100 text-slate-700">{version.sourceLabel}</span>
                    <span>{version.createdAtLabel}</span>
                    <span>
                      {version.provider ?? "—"} / {version.model ?? "—"}
                    </span>
                    <span className={gateFailed ? "font-medium text-amber-600" : "font-medium text-emerald-600"}>
                      {gateFailed ? "هشدار منبع" : "سازگار با منبع"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs font-medium text-blue-700 hover:underline"
                      onClick={() => setExpandedId(expanded ? null : version.id)}
                    >
                      {expanded ? "بستن" : "نمایش متن"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary px-2 py-1 text-xs"
                      disabled={busy}
                      onClick={() => void restore(version)}
                    >
                      برگرداندن این نسخه
                    </button>
                  </div>
                </div>
                {expanded ? (
                  <div className="article-text panel-muted mt-2 max-h-60 overflow-y-auto p-3 text-xs leading-6 text-slate-700">
                    {version.text}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p> : null}
    </div>
  );
}
