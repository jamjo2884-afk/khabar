"use client";

import { useState } from "react";
import { apiPost } from "@/lib/client";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    const result = await apiPost<{ error?: string }>("/api/auth/login", { password });
    setBusy(false);

    if (!result.ok) {
      setError(result.data?.error ?? "ورود ناموفق بود.");
      return;
    }

    window.location.href = "/";
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-lg font-bold text-white shadow-sm">
            ن
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">نیوزبات ۲</h1>
            <p className="mt-1 text-xs text-slate-500">برای ادامه رمز دسترسی را وارد کنید.</p>
          </div>
        </div>

        <form onSubmit={submit} className="card card-pad space-y-4">
          <div>
            <label className="label" htmlFor="password">
              رمز
            </label>
            <input
              id="password"
              type="password"
              className="field"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              dir="ltr"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={busy}>
            {busy ? "در حال ورود…" : "ورود"}
          </button>

          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        </form>
      </div>
    </div>
  );
}
