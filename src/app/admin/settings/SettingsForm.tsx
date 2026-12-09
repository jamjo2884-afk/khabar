"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPost } from "@/lib/client";
import TextField from "@/components/TextField";
import type { ProviderInfo } from "@/lib/types";

interface SettingsPayload {
  provider: string;
  model: string;
  customBaseUrl: string;
  rewriteInstructions: string;
  dailyLimit: number;
  hasApiKey: boolean;
  keyFromEnv: boolean;
  usageToday: number;
}

interface SettingsResponse {
  settings?: SettingsPayload;
  providers?: ProviderInfo[];
  error?: string;
}

export default function SettingsForm() {
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [provider, setProvider] = useState("openai");
  const [model, setModel] = useState("");
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [rewriteInstructions, setRewriteInstructions] = useState("");
  const [dailyLimit, setDailyLimit] = useState("50");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [keyFromEnv, setKeyFromEnv] = useState(false);
  const [usageToday, setUsageToday] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function apply(payload: SettingsResponse) {
    if (payload.providers) setProviders(payload.providers);
    const settings = payload.settings;
    if (!settings) return;
    setProvider(settings.provider);
    setModel(settings.model);
    setCustomBaseUrl(settings.customBaseUrl);
    setRewriteInstructions(settings.rewriteInstructions);
    setDailyLimit(String(settings.dailyLimit));
    setHasApiKey(settings.hasApiKey);
    setKeyFromEnv(settings.keyFromEnv);
    setUsageToday(settings.usageToday);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await apiGet<SettingsResponse>("/api/admin/settings");
      if (cancelled) return;
      setLoading(false);
      if (!result.ok || !result.data) {
        setError("خواندن تنظیمات ناموفق بود.");
        return;
      }
      apply(result.data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleProviderChange(nextProvider: string) {
    const previousDefault = providers.find((item) => item.id === provider)?.defaultModel ?? "";
    const nextDefault = providers.find((item) => item.id === nextProvider)?.defaultModel ?? "";
    setProvider(nextProvider);
    if (nextDefault && (model.trim().length === 0 || model === previousDefault)) {
      setModel(nextDefault);
    }
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const result = await apiPost<SettingsResponse>("/api/admin/settings", {
      provider,
      model,
      customBaseUrl,
      rewriteInstructions,
      apiKey,
      dailyLimit: Number.parseInt(dailyLimit, 10) || 50,
    });

    setSaving(false);

    if (!result.ok || !result.data) {
      setError(result.data?.error ?? "ذخیره تنظیمات ناموفق بود.");
      return;
    }

    setApiKey("");
    apply(result.data);
    setNotice("تنظیمات ذخیره شد.");
  }

  const activeProvider = providers.find((item) => item.id === provider);

  if (loading) {
    return <div className="card card-pad text-sm text-slate-500">در حال خواندن تنظیمات…</div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <section className="card card-pad space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">ارائه‌دهنده و مدل</h2>
          <p className="mt-1 text-xs text-slate-500">مدل فعال برای همه بازنویسی‌ها استفاده می‌شود.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="provider">
              ارائه‌دهنده
            </label>
            <select
              id="provider"
              className="field"
              value={provider}
              onChange={(event) => handleProviderChange(event.target.value)}
            >
              {providers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <TextField
            id="model"
            label="مدل"
            value={model}
            onChange={setModel}
            placeholder={activeProvider?.defaultModel ?? "gpt-4o-mini"}
            dir="ltr"
          />
        </div>

        {activeProvider?.defaultModel ? (
          <p className="-mt-2 text-xs text-slate-400">پیشنهاد برای این ارائه‌دهنده: {activeProvider.defaultModel}</p>
        ) : null}

        {activeProvider?.needsBaseUrl ? (
          <TextField
            id="base-url"
            label="نشانی پایه API"
            value={customBaseUrl}
            onChange={setCustomBaseUrl}
            placeholder="https://api.example.com/v1"
            dir="ltr"
          />
        ) : null}
      </section>

      <section className="card card-pad space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">کلید API</h2>
          <p className="mt-1 text-xs text-slate-500">کلید فقط در سرور نگه‌داری می‌شود و نمایش داده نمی‌شود.</p>
        </div>

        <div>
          <label className="label" htmlFor="api-key">
            کلید
          </label>
          <input
            id="api-key"
            type="password"
            className="field"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder={hasApiKey ? "کلید ذخیره شده است؛ برای تغییر مقدار تازه وارد کنید" : "کلید را وارد کنید"}
            dir="ltr"
            autoComplete="off"
          />
        </div>

        <p className="text-xs text-slate-500">
          {keyFromEnv
            ? "کلید از .env.local خوانده می‌شود و بر تنظیمات اولویت دارد."
            : hasApiKey
              ? "کلید در تنظیمات ذخیره شده است."
              : "کلید ذخیره نشده است."}
        </p>
      </section>

      <section className="card card-pad space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">بازنویسی</h2>
          <p className="mt-1 text-xs text-slate-500">سقف روزانه از تعداد بازنویسی‌های امروز شمرده می‌شود.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            id="daily-limit"
            label="سقف روزانه بازنویسی"
            value={dailyLimit}
            onChange={setDailyLimit}
            dir="ltr"
          />
          <div className="flex items-end">
            <p className="text-xs text-slate-500">استفاده امروز: {usageToday} مورد</p>
          </div>
        </div>

        <TextField
          id="instructions"
          label="دستور بازنویسی سفارشی"
          value={rewriteInstructions}
          onChange={setRewriteInstructions}
          multiline
        />
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
          {saving ? "در حال ذخیره…" : "ذخیره تنظیمات"}
        </button>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {notice ? <p className="text-sm text-emerald-700">{notice}</p> : null}
      </div>
    </form>
  );
}
