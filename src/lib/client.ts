export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

export async function apiRequest<T>(
  method: "GET" | "POST" | "DELETE",
  url: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      cache: "no-store",
      ...(body === undefined
        ? {}
        : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });

    let data: T | null = null;
    try {
      data = (await response.json()) as T;
    } catch {
      data = null;
    }

    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

export function apiGet<T>(url: string): Promise<ApiResult<T>> {
  return apiRequest<T>("GET", url);
}

export function apiPost<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  return apiRequest<T>("POST", url, body);
}

export function apiDelete<T>(url: string): Promise<ApiResult<T>> {
  return apiRequest<T>("DELETE", url);
}
