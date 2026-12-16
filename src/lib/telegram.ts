import { parseChosenHeadline } from "./headlines";

export interface TelegramSource {
  title: string;
  url: string;
  rewrite: string | null;
  feedTitle: string | null;
}

export interface TelegramTexts {
  /** خبر در یک خط: تیتر و خلاصه در یک خط. */
  oneLine: string;
  /** خبر ساده: تیتر، پاراگراف‌های کوتاه و پیوند منبع. */
  simpleText: string;
}

/** نشانه‌های مارک‌داون را از متن پاک می‌کند. */
export function cleanMarkdown(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|\s)\*([^\*\n]+)\*(?=\s|$|[.،؛])/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/** متن را به یک خط ساده تبدیل می‌کند: مارک‌داون پاک، فاصله‌ها یکی. */
function oneLineText(text: string): string {
  return cleanMarkdown(text).replace(/\s+/g, " ").replace(/\s+([.،؛؟!]) /g, "$1 ").trim();
}

/** جمله‌های متن را جدا می‌کند. */
export function splitSentences(text: string): string[] {
  const clean = oneLineText(text);
  if (!clean) return [];
  const parts = clean.match(/[^.!؟?…]+(?:[.!؟?…]+|$)/g) ?? [clean];
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** بندهای متن بازنویسی را برمی‌گرداند. */
function bodyParagraphs(rewrite: string | null | undefined): string[] {
  if (!rewrite) return [];
  return cleanMarkdown(rewrite)
    .split(/\n{2,}/)
    .map((part) => part.replace(/\n/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** خط تیتر انتخاب‌شده را از بند اول جدا می‌کند تا لید بماند. */
function bodyWithoutTitle(paragraphs: string[], title: string): string[] {
  if (!title || paragraphs.length === 0) return paragraphs;
  const first = paragraphs[0] ?? "";
  if (!first.startsWith(title)) return paragraphs;
  const rest = first.slice(title.length).trim();
  return rest ? [rest, ...paragraphs.slice(1)] : paragraphs.slice(1);
}

/** تیتر و بندهای متن را آماده می‌کند. تیتر انتخاب‌شده جلوتر از عنوان منبع است. */
function prepare(article: TelegramSource): { title: string; paragraphs: string[] } {
  const paragraphs = bodyParagraphs(article.rewrite);
  const chosen = parseChosenHeadline(article.rewrite);
  if (chosen) {
    const title = oneLineText(chosen.title);
    return { title, paragraphs: bodyWithoutTitle(paragraphs, title) };
  }
  return { title: oneLineText(article.title), paragraphs };
}

/** از تیتر و بندهای آماده، متن تک‌خطی می‌سازد. */
function oneLineFromPrepared(prepared: { title: string; paragraphs: string[] }): string {
  const { title, paragraphs } = prepared;
  const firstSentence = splitSentences(paragraphs[0] ?? "")[0] ?? "";
  if (title && firstSentence && !firstSentence.startsWith(title)) {
    return oneLineText(`${title}؛ ${firstSentence}`);
  }
  return oneLineText(title || firstSentence);
}

/** از تیتر و بندهای آماده، متن ساده می‌سازد. */
function simpleFromPrepared(article: TelegramSource, prepared: { title: string; paragraphs: string[] }): string {
  const { title, paragraphs } = prepared;
  const parts: string[] = [];
  if (title) parts.push(title);
  parts.push(...toShortParagraphs(paragraphs));
  if (article.feedTitle || article.url) {
    const source = [article.feedTitle, article.url].filter(Boolean).join(" — ");
    parts.push(`منبع: ${source}`);
  }
  return parts.join("\n\n");
}

/** خبر را در یک خط خلاصه می‌کند: تیتر، بعد نخستین جمله لید. */
export function buildOneLine(article: TelegramSource): string {
  return oneLineFromPrepared(prepare(article));
}

/** چند خبر تک‌خطی را به‌صورت فهرست شماره‌دار می‌سازد. */
export function buildOneLineDigest(articles: TelegramSource[]): string {
  return articles
    .map((article) => buildOneLine(article))
    .filter(Boolean)
    .map((line, index) => `${index + 1}. ${line}`)
    .join("\n");
}

/** بندهای بلند را به پاراگراف‌های کوتاه (حداکثر دو جمله) تقسیم می‌کند. */
export function toShortParagraphs(paragraphs: string[]): string[] {
  const result: string[] = [];
  for (const paragraph of paragraphs) {
    const sentences = splitSentences(paragraph);
    if (sentences.length <= 2) {
      if (sentences.length) result.push(sentences.join(" "));
      continue;
    }
    for (let index = 0; index < sentences.length; index += 2) {
      result.push(sentences.slice(index, index + 2).join(" "));
    }
  }
  return result;
}

/** خبر ساده برای خواندن راحت: تیتر، پاراگراف‌های کوتاه و منبع. */
export function buildSimpleText(article: TelegramSource): string {
  return simpleFromPrepared(article, prepare(article));
}

export function toTelegramTexts(article: TelegramSource): TelegramTexts {
  const prepared = prepare(article);
  return {
    oneLine: oneLineFromPrepared(prepared),
    simpleText: simpleFromPrepared(article, prepared),
  };
}
