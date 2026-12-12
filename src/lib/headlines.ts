import { MAX_PROMPT_TEXT } from "./prompt";

export interface HeadlineSuggestion {
  title: string;
  lead: string;
}

const MAX_TITLE_LENGTH = 300;
const MAX_LEAD_LENGTH = 1000;

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

/**
 * پرامپت ساخت سه پیشنهاد تیتر و لید را می‌سازد.
 * خروجی مدل فقط یک آرایه JSON با سه شیء title و lead است.
 */
export function composeHeadlinePrompt(input: { text: string; title?: string | null }): string {
  const source = input.text.trim().slice(0, MAX_PROMPT_TEXT);
  const sourceTitle = input.title?.trim();

  const sections: string[] = [
    "برای متن خبری زیر سه پیشنهاد متفاوت برای تیتر و لید بنویس.",
    "",
    "## قواعد",
    "- هر پیشنهاد یک تیتر و یک لید دارد؛ تیتر حداکثر ۱۲ کلمه و لید یک یا دو جمله (حداکثر ۴۵ کلمه) باشد.",
    "- گزینه اول مستقیم و خبری، گزینه دوم کوتاه و صریح، گزینه سوم با زاویه‌ای جزئی‌تر و تأثیرگذار باشد؛ بدون اغراق و بدون کلیشه.",
    "- فقط از اطلاعات همین متن استفاده کن. هیچ عدد، نام، تاریخ یا نقل‌قول تازه‌ای اضافه نکن.",
    "- اگر عددی در تیتر یا لید می‌آوری، همان عدد دقیقاً باید در متن باشد.",
    "- خروجی فقط JSON باشد: یک آرایه با سه شیء، هر شیء با دو کلید title و lead. هیچ متن دیگری ننویس.",
    "",
    `مثال قالب خروجی: [{"title":"...","lead":"..."},{"title":"...","lead":"..."},{"title":"...","lead":"..."}]`,
  ];

  if (sourceTitle) {
    sections.push("", "## عنوان منبع", sourceTitle);
  }

  sections.push("", "## متن", source);
  return sections.join("\n");
}

/**
 * خروجی مدل را به پیشنهادهای تیتر و لید تبدیل می‌کند.
 * کدبندی مارک‌داون و متن اضافه دور JSON را هم تحمل می‌کند.
 */
export function parseHeadlineSuggestions(raw: string): HeadlineSuggestion[] {
  const unwrapped = raw.replace(/```(?:json)?/gi, "").trim();
  const start = unwrapped.indexOf("[");
  const end = unwrapped.lastIndexOf("]");
  if (start < 0 || end <= start) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(unwrapped.slice(start, end + 1)) as unknown;
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const suggestions: HeadlineSuggestion[] = [];
  const seen = new Set<string>();
  for (const item of parsed) {
    const record = asRecord(item);
    if (!record) continue;
    const title = cleanText(record.title, MAX_TITLE_LENGTH);
    const lead = cleanText(record.lead, MAX_LEAD_LENGTH);
    if (!title || !lead) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push({ title, lead });
    if (suggestions.length >= 3) break;
  }

  return suggestions;
}

function isPlainHeadlineLine(line: string, nextLine: string | undefined): boolean {
  const trimmed = line.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("==")) return true;
  if (nextLine !== undefined && nextLine.trim() !== "") return false;
  if (trimmed.length > 120) return false;
  return !/[.؟!…]$/.test(trimmed);
}

/**
 * تیتر و لید انتخاب‌شده را از ابتدای متن بازنویسی برمی‌گرداند.
 * فقط وقتی تیتر مارک‌داون (#) در ابتدای متن باشد نتیجه می‌دهد؛ وگرنه null.
 */
export function parseChosenHeadline(rewrite: string | null | undefined): HeadlineSuggestion | null {
  if (!rewrite) return null;
  const lines = rewrite.replace(/\r\n/g, "\n").split("\n");
  let index = 0;
  const lineAt = (i: number): string => lines[i] ?? "";
  while (index < lines.length && lineAt(index).trim() === "") index += 1;
  if (index >= lines.length) return null;

  const first = lineAt(index).trim();
  if (!first.startsWith("#")) return null;
  const title = first.replace(/^#+\s*/, "").trim().slice(0, MAX_TITLE_LENGTH);
  if (!title) return null;
  index += 1;
  while (index < lines.length && lineAt(index).trim() === "") index += 1;

  const leadLines: string[] = [];
  while (index < lines.length && lineAt(index).trim() !== "") {
    leadLines.push(lineAt(index).trim());
    index += 1;
  }
  const lead = leadLines.join(" ").replace(/\s+/g, " ").trim().slice(0, MAX_LEAD_LENGTH);
  if (!lead) return null;

  return { title, lead };
}

/**
 * تیتر و لید انتخاب‌شده را جای تیتر و بند اول متن بازنویسی می‌گذارد.
 * بقیه متن دست نخورده می‌ماند.
 */
export function applyHeadlineSuggestion(rewrite: string, suggestion: HeadlineSuggestion): string {
  const title = suggestion.title.trim();
  const lead = suggestion.lead.trim();
  const header = `# ${title}\n${lead}`;

  const lines = rewrite.replace(/\r\n/g, "\n").split("\n");
  let index = 0;
  const lineAt = (i: number): string => lines[i] ?? "";
  while (index < lines.length && lineAt(index).trim() === "") index += 1;
  if (index >= lines.length) return header;

  if (isPlainHeadlineLine(lineAt(index), lines[index + 1])) {
    index += 1;
    while (index < lines.length && lineAt(index).trim() === "") index += 1;
  }

  while (index < lines.length && lineAt(index).trim() !== "") index += 1;
  while (index < lines.length && lineAt(index).trim() === "") index += 1;

  const rest = lines.slice(index).join("\n").trim();
  return rest ? `${header}\n\n${rest}` : header;
}
