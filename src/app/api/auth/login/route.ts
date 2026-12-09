import { NextResponse } from "next/server";
import { AUTH_COOKIE, appPassword, authToken } from "@/lib/auth";
import { jsonError, readJsonObject, textField } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const password = appPassword();
  if (!password) return NextResponse.json({ ok: true });

  if (textField(body, "password") !== password) {
    return jsonError("رمز نادرست است.", 401);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE, await authToken(password), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    secure: new URL(request.url).protocol === "https:",
  });

  return response;
}
