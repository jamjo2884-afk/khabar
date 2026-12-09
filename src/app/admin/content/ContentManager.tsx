"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPost } from "@/lib/client";
import TextField from "@/components/TextField";

interface StyleGuide {
  id: string;
  name: string;
  content: string;
  isActive: boolean;
}

interface Template {
  id: string;
  name: string;
  content: string;
}

interface GuideForm {
  id: string;
  name: string;
  content: string;
  isActive: boolean;
}

interface TemplateForm {
  id: string;
  name: string;
  content: string;
}

const EMPTY_GUIDE: GuideForm = { id: "", name: "", content: "", isActive: false };
const EMPTY_TEMPLATE: TemplateForm = { id: "", name: "", content: "" };

export default function ContentManager() {
  const [guides, setGuides] = useState<StyleGuide[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [guide, setGuide] = useState<GuideForm>(EMPTY_GUIDE);
  const [template, setTemplate] = useState<TemplateForm>(EMPTY_TEMPLATE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const [guideResult, templateResult] = await Promise.all([
      apiGet<{ guides: StyleGuide[] }>("/api/admin/style-guides"),
      apiGet<{ templates: Template[] }>("/api/admin/templates"),
    ]);
    if (guideResult.data) setGuides(guideResult.data.guides);
    if (templateResult.data) setTemplates(templateResult.data.templates);
  }

  useEffect(() => {
    void load();
  }, []);

  async function send(url: string, body: unknown, message: string): Promise<boolean> {
    setBusy(true);
    setError("");
    setNotice("");

    const result = await apiPost<{ error?: string }>(url, body);
    setBusy(false);

    if (!result.ok) {
      setError(result.data?.error ?? "ذخیره ناموفق بود.");
      return false;
    }

    setNotice(message);
    await load();
    return true;
  }

  async function saveGuide(form: GuideForm) {
    if (await send("/api/admin/style-guides", form, "راهنمای سبک ذخیره شد.")) {
      setGuide(EMPTY_GUIDE);
    }
  }

  async function saveTemplate(form: TemplateForm) {
    if (await send("/api/admin/templates", form, "قالب ذخیره شد.")) {
      setTemplate(EMPTY_TEMPLATE);
    }
  }

  return (
    <div className="space-y-5">
      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p> : null}

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-slate-900">راهنمای سبک</h2>
          <p className="mt-1 text-xs text-slate-500">راهنمای فعال در پرامپت بازنویسی استفاده می‌شود.</p>
        </div>

        {guides.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {guides.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">{item.name}</span>
                    {item.isActive ? (
                      <span className="badge bg-emerald-50 text-emerald-700">فعال</span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-400">{item.content.split("\n")[0]}</div>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => setGuide({ ...item })}>
                    ویرایش
                  </button>
                  {item.isActive ? null : (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={busy}
                      onClick={() => void saveGuide({ ...item, isActive: true })}
                    >
                      فعال کردن
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-sm text-slate-500">هنوز راهنمایی ثبت نشده است.</p>
        )}

        <div className="panel-muted m-4 space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              id="guide-name"
              label="نام"
              value={guide.name}
              onChange={(name) => setGuide({ ...guide, name })}
              placeholder="مثلاً سبک اقتصادی"
            />
            <label className="mt-6 flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={guide.isActive}
                onChange={(event) => setGuide({ ...guide, isActive: event.target.checked })}
              />
              همین راهنما فعال باشد
            </label>
          </div>

          <TextField
            id="guide-content"
            label="متن راهنما"
            value={guide.content}
            onChange={(content) => setGuide({ ...guide, content })}
            multiline
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !guide.name.trim() || !guide.content.trim()}
              onClick={() => void saveGuide(guide)}
            >
              {guide.id ? "ذخیره تغییر" : "افزودن راهنما"}
            </button>
            {guide.id ? (
              <button type="button" className="btn btn-ghost" onClick={() => setGuide(EMPTY_GUIDE)}>
                انصراف
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-slate-900">قالب خروجی</h2>
          <p className="mt-1 text-xs text-slate-500">قالب اول در پرامپت استفاده می‌شود.</p>
        </div>

        {templates.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {templates.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-800">{item.name}</div>
                  <div className="mt-0.5 truncate text-xs text-slate-400">{item.content.split("\n")[0]}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => setTemplate({ id: item.id, name: item.name, content: item.content })}
                >
                  ویرایش
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-sm text-slate-500">هنوز قالبی ثبت نشده است.</p>
        )}

        <div className="panel-muted m-4 space-y-3 p-4">
          <TextField
            id="template-name"
            label="نام قالب"
            value={template.name}
            onChange={(name) => setTemplate({ ...template, name })}
          />
          <TextField
            id="template-content"
            label="متن قالب"
            value={template.content}
            onChange={(content) => setTemplate({ ...template, content })}
            multiline
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !template.name.trim() || !template.content.trim()}
              onClick={() => void saveTemplate(template)}
            >
              {template.id ? "ذخیره تغییر" : "افزودن قالب"}
            </button>
            {template.id ? (
              <button type="button" className="btn btn-ghost" onClick={() => setTemplate(EMPTY_TEMPLATE)}>
                انصراف
              </button>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
