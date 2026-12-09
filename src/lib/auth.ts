export const AUTH_COOKIE = "newsbot_auth";

let cache: { password: string; token: string } | null = null;

/** رمز مشترک برنامه. خالی یعنی ورود غیرفعال است. */
export function appPassword(): string {
  return (process.env.APP_PASSWORD ?? "").trim();
}

/** توکن ثابت کوکی از رمز ساخته می‌شود؛ رمز خودش در کوکی نمی‌رود. */
export async function authToken(password: string): Promise<string> {
  if (cache?.password === password) return cache.token;

  const data = new TextEncoder().encode(`newsbot:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const token = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");

  cache = { password, token };
  return token;
}
