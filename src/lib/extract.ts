import { JSDOM, VirtualConsole } from "jsdom";
import { Readability } from "@mozilla/readability";
import { assertPublicUrl } from "./url-guard";

interface ExtractedText {
  title: string;
  text: string;
}

export class ExtractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExtractError";
  }
}

const FETCH_TIMEOUT_MS = 20_000;
const MIN_TEXT_LENGTH = 80;

const BOILERPLATE_PATTERNS: RegExp[] = [
  /ورود به حساب/i,
  /ثبت ?نام/i,
  /اشتراک در خبرنامه/i,
  /خبرنامه/i,
  /تبلیغات/i,
  /کلیک کنید/i,
  /بیشتر بخوانید/i,
  /تمام حقوق (محفوظ|برای)/i,
  /کپی ?رایت/i,
  /نسخه چاپی/i,
  /کپی لینک/i,
  /منوی اصلی/i,
  /اشتراک ?گذاری/i,
  /follow us/i,
  /subscribe/i,
  /sign in/i,
  /cookie/i,
];

function isBoilerplate(line: string): boolean {
  return BOILERPLATE_PATTERNS.some((pattern) => pattern.test(line));
}

export function assertHttpUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new ExtractError("نشانی وارد‌شده معتبر نیست.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ExtractError("فقط نشانی‌های http و https پشتیبانی می‌شوند.");
  }
  return parsed;
}

/** متن را از خطوط تکراری، تبلیغ و منو پاک می‌کند. */
function cleanText(input: string): string {
  const normalized = input
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[\t\f\v ]+/g, " ");

  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length >= 3 && !isBoilerplate(line));

  const result: string[] = [];
  for (const line of lines) {
    if (result[result.length - 1] !== line) result.push(line);
  }

  return result.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function createDom(html: string, url?: string): JSDOM {
  const virtualConsole = new VirtualConsole();
  return new JSDOM(html, url ? { url, virtualConsole } : { virtualConsole });
}

export function stripHtml(html: string): string {
  const dom = createDom(html);
  dom.window.document
    .querySelectorAll("script, style, noscript, iframe, form, nav, aside, footer, header, svg")
    .forEach((element) => element.remove());
  return cleanText(dom.window.document.body?.textContent ?? "");
}

const PAGE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "fa-IR,fa;q=0.9,en;q=0.5",
};

/** صفحه را با تغییر مسیر امن می‌خواند. هر گام دوباره بررسی می‌شود. */
async function fetchPage(startUrl: URL): Promise<Response> {
  let current = startUrl;

  for (let hop = 0; hop < 4; hop += 1) {
    let response: Response;
    try {
      response = await fetch(current, {
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: PAGE_HEADERS,
      });
    } catch {
      throw new ExtractError("دریافت صفحه ناموفق بود. اتصال یا نشانی را بررسی کنید.");
    }

    if (response.status < 300 || response.status >= 400) return response;

    const location = response.headers.get("location");
    if (!location) throw new ExtractError("تغییر مسیر صفحه نامعتبر بود.");

    let next: URL;
    try {
      next = new URL(location, current);
    } catch {
      throw new ExtractError("تغییر مسیر صفحه نامعتبر بود.");
    }
    current = await assertPublicUrl(next.toString());
  }

  throw new ExtractError("تعداد تغییر مسیر صفحه زیاد است.");
}

export async function extractFromUrl(rawUrl: string): Promise<ExtractedText> {
  const url = await assertPublicUrl(rawUrl);
  const response = await fetchPage(url);

  if (!response.ok) {
    throw new ExtractError(`سرور صفحه کد ${response.status} برگرداند.`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType && !/html|xml/i.test(contentType)) {
    throw new ExtractError("لینک یک صفحه HTML نیست.");
  }

  const html = await response.text();
  const dom = createDom(html, url.toString());
  const reader = new Readability(dom.window.document);
  const parsed = reader.parse();

  const text = cleanText(parsed?.textContent ?? "") || stripHtml(html);
  if (text.length < MIN_TEXT_LENGTH) {
    throw new ExtractError("متن اصلی صفحه پیدا نشد.");
  }

  const title = (parsed?.title ?? dom.window.document.title ?? "").trim() || url.toString();

  return { title, text };
}
