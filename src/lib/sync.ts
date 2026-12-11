import Parser from "rss-parser";
import { prisma } from "./prisma";
import { assertHttpUrl, extractFromUrl, stripHtml } from "./extract";
import { writeLog } from "./logs";
import { mapWithConcurrency } from "./concurrency";
import { detectArticleType, detectTopic } from "./classify";

const MAX_ITEMS_PER_FEED = 10;
const FETCH_TIMEOUT_MS = 20_000;
const MIN_TEXT_LENGTH = 80;
const FEED_CONCURRENCY = 3;
const RECENT_TITLES = 500;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface FeedSyncResult {
  feedId: string;
  title: string;
  created: number;
  skipped: number;
  failed: number;
  error?: string;
}

export interface SyncSummary {
  created: number;
  feeds: FeedSyncResult[];
}

interface Candidate {
  title: string;
  url: string;
  text: string;
  topic: string | null;
  type: ReturnType<typeof detectArticleType>;
}

interface Collected {
  result: FeedSyncResult;
  candidates: Candidate[];
}

function itemFallbackText(item: Parser.Item): string {
  const raw = item as unknown as Record<string, unknown>;
  const candidate = raw["content:encoded"] ?? item.content ?? item.summary ?? item.contentSnippet ?? "";
  return stripHtml(typeof candidate === "string" ? candidate : "");
}

/** عنوان را برای مقایسه ساده می‌کند. */
function titleKey(title: string): string {
  return title
    .replace(/[\u200c\u200e\u200f]/g, " ")
    .replace(/[.,;:!?؟؛،«»"'()\-–—…]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, init);
      if (response.status < 500) return response;
      lastError = new Error(`سرور خوراک کد ${response.status} برگرداند.`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw lastError instanceof Error ? lastError : new Error("دریافت خوراک ناموفق بود.");
}

/** خوراک را می‌خواند و مقاله‌های تازه را جمع می‌کند. چیزی ذخیره نمی‌کند. */
async function collectFeed(feed: { id: string; title: string; url: string }, titles: Set<string>): Promise<Collected> {
  const result: FeedSyncResult = {
    feedId: feed.id,
    title: feed.title,
    created: 0,
    skipped: 0,
    failed: 0,
  };
  const candidates: Candidate[] = [];

  try {
    assertHttpUrl(feed.url);
    const response = await fetchWithRetry(feed.url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, application/xml, text/xml, */*" },
    });

    if (!response.ok) {
      throw new Error(`سرور خوراک کد ${response.status} برگرداند.`);
    }

    const parser = new Parser({ timeout: FETCH_TIMEOUT_MS });
    const parsed = await parser.parseString(await response.text());
    const items = (parsed.items ?? []).slice(0, MAX_ITEMS_PER_FEED);

    for (const item of items) {
      const link = (item.link ?? item.guid ?? "").trim();
      let articleUrl: string;
      try {
        articleUrl = assertHttpUrl(link).toString();
      } catch {
        result.failed += 1;
        continue;
      }

      const exists = await prisma.article.findUnique({ where: { url: articleUrl }, select: { id: true } });
      if (exists) {
        result.skipped += 1;
        continue;
      }

      let title = (item.title ?? "").trim();
      let text = "";

      try {
        const extracted = await extractFromUrl(articleUrl);
        text = extracted.text;
        if (!title) title = extracted.title;
      } catch {
        // استخراج متن ممکن است به دلیل محافظت سایت شکست بخورد؛ از خلاصه خوراک استفاده می‌کنیم.
        text = itemFallbackText(item);
      }

      if (!title) title = articleUrl;
      if (text.length < MIN_TEXT_LENGTH) {
        result.failed += 1;
        continue;
      }

      if (titles.has(titleKey(title))) {
        result.skipped += 1;
        continue;
      }

      candidates.push({
        title,
        url: articleUrl,
        text,
        // هرگز دسته‌ای دستی ذخیره نمی‌شود؛ تازه‌ها topicManual=false دارند.
        // مسیر تغییر دستی (route topic) و بک‌فیل فقط topicManual=false را عوض می‌کنند.
        topic: (item.categories?.[0] ?? "").trim() || detectTopic(articleUrl, title, text),
        type: detectArticleType(articleUrl, title, text),
      });
    }
  } catch (error) {
    result.error = error instanceof Error ? error.message : "همگام‌سازی این خوراک ناموفق بود.";
  }

  await prisma.feed.update({ where: { id: feed.id }, data: { lastFetchedAt: new Date() } });
  return { result, candidates };
}

export async function syncAllFeeds(): Promise<SyncSummary> {
  const [feeds, recent] = await Promise.all([
    prisma.feed.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
    prisma.article.findMany({ select: { title: true }, orderBy: { createdAt: "desc" }, take: RECENT_TITLES }),
  ]);

  const titles = new Set(recent.map((item) => titleKey(item.title)));
  const collected = await mapWithConcurrency(feeds, FEED_CONCURRENCY, (feed) => collectFeed(feed, titles));

  const results: FeedSyncResult[] = [];
  for (const { result, candidates } of collected) {
    for (const candidate of candidates) {
      const key = titleKey(candidate.title);
      if (titles.has(key)) {
        result.skipped += 1;
        continue;
      }

      try {
        await prisma.article.create({
          data: {
            feedId: result.feedId,
            title: candidate.title,
            url: candidate.url,
            rawText: candidate.text,
            status: "NEW",
            topic: candidate.topic,
            type: candidate.type,
          },
        });
        titles.add(key);
        result.created += 1;
      } catch {
        result.skipped += 1;
      }
    }
    results.push(result);
  }

  const created = results.reduce((total, item) => total + item.created, 0);
  const hasErrors = results.some((item) => item.error);

  await writeLog(
    "INFO",
    `sync: ${created} article(s) from ${feeds.length} feed(s)${hasErrors ? " with errors" : ""}`,
  );

  return { created, feeds: results };
}
