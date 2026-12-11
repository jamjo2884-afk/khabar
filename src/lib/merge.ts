import { MAX_PROMPT_TEXT } from "./prompt";

export const MERGE_MIN_SOURCES = 2;
export const MERGE_MAX_SOURCES = 10;

export interface MergeSourceText {
  id: string;
  title: string;
  url: string;
  rawText: string;
}

/** شناسه‌های ارسالی را تمیز می‌کند: رشته‌های خالی و تکراری حذف می‌شوند. */
export function cleanMergeIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const ids: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const id = item.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }

  return ids;
}

/** منبع‌ها را به ترتیب انتخاب کاربر برمی‌گرداند. */
export function orderMergeSources<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered: T[] = [];
  for (const id of ids) {
    const item = byId.get(id);
    if (item) ordered.push(item);
  }
  return ordered;
}

/** خطای انتخاب ترکیب را می‌دهد؛ انتخاب درست null می‌گیرد. */
export function mergeValidationError(input: {
  ids: string[];
  foundCount: number;
  anyAlreadyMerged: boolean;
  anyEmptyText: boolean;
}): string | null {
  if (input.ids.length < MERGE_MIN_SOURCES) {
    return "برای ترکیب دست‌کم دو خبر انتخاب کنید.";
  }
  if (input.ids.length > MERGE_MAX_SOURCES) {
    return `در هر ترکیب حداکثر ${MERGE_MAX_SOURCES} خبر می‌توان گذاشت.`;
  }
  if (input.foundCount !== input.ids.length) {
    return "یکی از خبرهای انتخاب‌شده پیدا نشد.";
  }
  if (input.anyAlreadyMerged) {
    return "یکی از خبرها قبلاً در یک خبر ترکیبی استفاده شده است.";
  }
  if (input.anyEmptyText) {
    return "متن خام یکی از خبرها خالی است.";
  }
  return null;
}

function perSourceCap(count: number): number {
  return Math.max(3000, Math.floor(MAX_PROMPT_TEXT / Math.max(1, count)));
}

/** بلوک‌های متن منبع‌ها؛ سقف هر منبع برابر است. خالص است. */
export function mergedSourceBlocks(sources: MergeSourceText[]): string {
  const cap = perSourceCap(sources.length);
  return sources
    .map((s, i) => `### منبع ${i + 1}: ${s.title.trim()}\nنشانی: ${s.url.trim()}\n\n${s.rawText.trim().slice(0, cap)}`)
    .join("\n\n---\n\n");
}

/** عنوان مقاله ترکیبی از عنوان منبع‌ها ساخته می‌شود. */
export function mergedTitleFor(sources: Array<{ title: string }>): string {
  const titles = sources.map((source) => source.title.trim()).filter(Boolean);
  const joined = titles.join(" و ");
  return joined.length > 200 ? `${joined.slice(0, 197)}…` : joined;
}

/** نشانی یکتای داخلی مقاله ترکیبی را می‌سازد؛ در وب باز نمی‌شود. */
export function mergedUrlFor(ids: string[]): string {
  return `merged://${ids.join("+")}`.slice(0, 500);
}
