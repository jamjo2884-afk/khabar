"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import TopicBadge from "@/components/TopicBadge";

export interface TelegramItem {
  id: string;
  oneLine: string;
  simpleText: string;
  topic: string | null;
  typeLabel: string;
  feedTitle: string | null;
  updatedAtLabel: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }
}

function CopyButton({ text, copied, onCopied, label }: { text: string; copied: boolean; onCopied: () => void; label: string }) {
  return (
    <button
      type="button"
      className={`btn btn-sm ${copied ? "btn-success" : "btn-secondary"}`}
      onClick={() => void copyText(text).then((ok) => ok && onCopied())}
    >
      <Icon name={copied ? "check" : "copy"} />
      {copied ? "کپی شد" : label}
    </button>
  );
}

export default function TelegramList({ items }: { items: TelegramItem[] }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const digest = items
    .map((item) => item.oneLine)
    .filter(Boolean)
    .map((line, index) => `${index + 1}. ${line}`)
    .join("\n");

  return (
    <div className="space-y-4">
      <div className="card card-pad flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">فهرست همه خبرهای تک‌خطی</p>
          <p className="mt-0.5 text-xs leading-5 text-slate-500">
            یک پیام آماده برای ارسال: هر خبر یک خط، با شماره.
          </p>
        </div>
        <CopyButton
          label="کپی فهرست تک‌خطی"
          text={digest}
          copied={copiedKey === "digest"}
          onCopied={() => setCopiedKey("digest")}
        />
      </div>

      {items.map((item) => (
        <article key={item.id} className="card card-pad space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {item.topic ? <TopicBadge topic={item.topic} /> : null}
            <span className="badge bg-slate-100 text-slate-600">{item.typeLabel}</span>
            {item.feedTitle ? <span className="text-xs text-slate-400">{item.feedTitle}</span> : null}
            <span className="mr-auto text-xs text-slate-400">{item.updatedAtLabel}</span>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-800">خبر تک‌خطی</h2>
              <CopyButton
                label="کپی تک‌خطی"
                text={item.oneLine}
                copied={copiedKey === `${item.id}-one`}
                onCopied={() => setCopiedKey(`${item.id}-one`)}
              />
            </div>
            <p className="panel-muted px-3.5 py-3 text-sm leading-7 text-slate-800" dir="rtl">
              {item.oneLine || "—"}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-800">خبر ساده</h2>
              <CopyButton
                label="کپی خبر ساده"
                text={item.simpleText}
                copied={copiedKey === `${item.id}-simple`}
                onCopied={() => setCopiedKey(`${item.id}-simple`)}
              />
            </div>
            <div className="article-text panel-muted whitespace-pre-wrap px-3.5 py-3 text-slate-800" dir="rtl">
              {item.simpleText || "—"}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
