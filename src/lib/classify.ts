export const ARTICLE_TYPES = ["خبر", "گزارش", "مصاحبه", "تحلیل", "نامشخص"] as const;

export type ArticleTypeLabel = (typeof ARTICLE_TYPES)[number];
export type ArticleType = Exclude<ArticleTypeLabel, "نامشخص"> | null;

const TYPE_RULES: Array<{ type: Exclude<ArticleTypeLabel, "نامشخص">; patterns: string[] }> = [
  { type: "مصاحبه", patterns: ["/interview/", "مصاحبه", "گفتگو با", "گفت‌وگو با"] },
  { type: "تحلیل", patterns: ["/analysis/", "/opinion/", "تحلیل", "یادداشت"] },
  { type: "گزارش", patterns: ["/report/", "گزارش"] },
  { type: "خبر", patterns: ["/articles/", "/news/", "خبر"] },
];

const TYPE_FROM_URL: Array<{ type: Exclude<ArticleTypeLabel, "نامشخص">; segments: string[] }> = [
  { type: "مصاحبه", segments: ["interview"] },
  { type: "تحلیل", segments: ["analysis", "opinion", "commentary"] },
  { type: "گزارش", segments: ["feature", "report", "reports"] },
  { type: "خبر", segments: ["articles", "news"] },
];

export function detectArticleType(url: string, title: string, text: string): ArticleType {
  let parsed: URL | null = null;
  try {
    parsed = new URL(url);
  } catch {
    parsed = null;
  }

  const segments = parsed ? parsed.pathname.split("/").filter(Boolean) : [];
  for (const rule of TYPE_FROM_URL) {
    if (segments.some((segment) => rule.segments.includes(segment))) return rule.type;
  }

  let path = "";
  try {
    path = decodeURIComponent(parsed?.pathname ?? url);
  } catch {
    path = parsed?.pathname ?? url;
  }
  const haystack = `${path} ${title}`.toLowerCase();
  for (const rule of TYPE_RULES) {
    if (rule.patterns.some((pattern) => haystack.includes(pattern.toLowerCase()))) return rule.type;
  }

  const intro = text.slice(0, 400);
  for (const rule of TYPE_RULES) {
    if (rule.patterns.some((pattern) => intro.includes(pattern))) return rule.type;
  }

  return null;
}

export const TOPICS = [
  "ایران",
  "جهان",
  "سیاست",
  "اقتصاد",
  "فناوری",
  "ورزش",
  "سلامت",
  "فرهنگ و هنر",
  "جامعه",
  "محیط زیست",
] as const;

export type TopicLabel = (typeof TOPICS)[number];

// ترتیب مهم است: موضوع خاص جلوتر از موضوع کلی می‌آید.
// اگر امتیاز دو موضوع برابر شود، موضوع جلوتر برنده است.
const TOPIC_RULES: Array<{ topic: TopicLabel; keywords: string[] }> = [
    { topic: "ورزش", keywords: ["فوتبال", "والیبال", "بسکتبال", "کشتی", "المپیک", "لیگ برتر", "قهرمانی جهان", "بازیکن", "مربی تیم", "تیم ملی", "کاراته", "مسابقات", "مدال"] },
  { topic: "اقتصاد", keywords: ["اقتصاد", "بازار", "بورس", "دلار", "تورم", "بانک مرکزی", "نفت و گاز", "قیمت طلا", "صادرات", "واردات", "قاچاق", "معدن"] },
  { topic: "فناوری", keywords: ["هوش مصنوعی", "فناوری", "اینترنت", "رمزنگاری", "دیجیتال", "مایکروسافت", "گوگل", "اپل", "آنتروپیک"] },
  { topic: "سلامت", keywords: ["سلامت", "بیماری", "ویروس", "واکسن", "درمان", "بیمارستان", "سرطان"] },
  { topic: "فرهنگ و هنر", keywords: ["فرهنگ و هنر", "سینما", "فیلم سینمایی", "موسیقی", "تئاتر", "جشنواره فیلم"] },
  { topic: "محیط زیست", keywords: ["محیط زیست", "تغییر اقلیم", "آلودگی هوا", "زلزله", "سیل", "کم آبی", "خشکسالی", "بارش برف", "برف روبی", "برفروبی", "هشدار هواشناسی", "وضعیت جاده"] },
  { topic: "جامعه", keywords: ["آموزش و پرورش", "دانش آموز", "دانشگاه", "جمعیت", "ازدواج", "طلاق", "مهاجرت", "خوابگاه", "مدارس", "مواد مخدر"] },
  { topic: "سیاست", keywords: ["انتخابات", "مجلس", "پارلمان", "رئیس جمهور", "تحریم", "مذاکره", "دیپلماسی", "جنگ", "وزیر خارجه", "سیاست"] },
  { topic: "ایران", keywords: ["ایران", "تهران", "جمهوری اسلامی", "وزارت خارجه ایران", "سفیر تهران"] },
  { topic: "جهان", keywords: ["آمریکا", "روسیه", "اوکراین", "اسرائیل", "غزه", "چین", "اروپا", "بریتانیا", "فرانسه", "آلمان", "سازمان ملل", "لبنان"] },
];

/** موضوع را بدون هوش مصنوعی پیدا می‌کند. اول عنوان و نشانی بررسی می‌شود. فقط اگر آنجا چیزی نبود، ابتدای متن هم بررسی می‌شود. */
export function detectTopic(url: string, title: string, text: string): TopicLabel | null {
  let path = url;
  try {
    path = decodeURIComponent(new URL(url).pathname);
  } catch {
    path = url;
  }
  const titleText = normalizeForCompare(title);
  const urlText = normalizeForCompare(path);
  const bodyText = normalizeForCompare(text.slice(0, 1500));

  function scoreFor(keywords: string[], useBody: boolean): number {
    let score = 0;
    for (const keyword of keywords) {
      const key = normalizeForCompare(keyword);
      if (!key) continue;
      const paddedKey = ` ${key} `;
      // جست‌وجوی تمام‌کلمه‌ای؛ «ورزش» داخل واژه‌های دیگر یا عبارت‌های نامربوط حساب نمی‌شود.
      if (` ${titleText} `.includes(paddedKey)) score += 3;
      if (` ${urlText} `.includes(paddedKey)) score += 2;
      if (useBody && ` ${bodyText} `.includes(paddedKey)) score += 1;
    }
    return score;
  }

  let best: TopicLabel | null = null;
  let bestScore = 0;
  for (const rule of TOPIC_RULES) {
    const score = scoreFor(rule.keywords, false);
    if (score > bestScore) {
      bestScore = score;
      best = rule.topic;
    }
  }
  if (best) return best;

  for (const rule of TOPIC_RULES) {
    const score = scoreFor(rule.keywords, true);
    if (score > bestScore) {
      bestScore = score;
      best = rule.topic;
    }
  }
  return best;
}

export function typeLabel(type: ArticleType): ArticleTypeLabel {
  return type ?? "نامشخص";
}

/** نوع ذخیره‌شده در دیتابیس (رشته) را به برچسب نمایشی تبدیل می‌کند. مقدار نامعتبر «نامشخص» می‌شود. */
export function typeLabelFromString(value: string | null | undefined): ArticleTypeLabel {
  return (ARTICLE_TYPES as readonly string[]).includes(value ?? "") ? (value as ArticleTypeLabel) : "نامشخص";
}

function normalizeForCompare(value: string): string {
  return value
    .replace(/[يإأآ]/g, "ی")
    .replace(/ة/g, "ه")
    .replace(/[ك]/g, "ک")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[\u200c\u200e\u200f]/g, " ")
    .replace(/[.,;:!?؟؛،«»"'`~@#$%^&*()_+=\-[\]{}|\\/<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const TOKEN_STOPLIST = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "as", "at", "by",
  "از", "به", "در", "و", "را", "که", "این", "آن", "برای", "با", "است", "شد", "می", "کرد", "گفت",
]);

function tokenSet(value: string): Set<string> {
  return new Set(
    normalizeForCompare(value)
      .split(" ")
      .filter((token) => token.length >= 2 && !TOKEN_STOPLIST.has(token)),
  );
}

export function titleSimilarity(a: string, b: string): number {
  const left = tokenSet(a);
  const right = tokenSet(b);
  if (left.size === 0 || right.size === 0) return 0;

  let shared = 0;
  for (const token of left) {
    if (right.has(token)) shared += 1;
  }

  return (2 * shared) / (left.size + right.size);
}

export interface ClassifiableArticle {
  id: string;
  title: string;
  topic: string | null;
  type: ArticleType;
}

export function buildTopicFilter(articles: ClassifiableArticle[]): string[] {
  const topics = new Map<string, number>();

  for (const article of articles) {
    if (article.topic) topics.set(article.topic, (topics.get(article.topic) ?? 0) + 1);
  }

  return [...topics.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "fa"))
    .map(([topic]) => topic);
}

export type ClusterMethod = "exact" | "title";

export interface ArticleCluster {
  key: string;
  method: ClusterMethod;
  members: ClassifiableArticle[];
}

export function clusterArticles(articles: ClassifiableArticle[]): ArticleCluster[] {
  const used = new Array<boolean>(articles.length).fill(false);
  const clusters: ArticleCluster[] = [];

  for (let index = 0; index < articles.length; index += 1) {
    if (used[index]) continue;

    const current = articles[index];
    if (!current) continue;

    const exactKey = normalizeForCompare(current.title);
    const exactMembers: ClassifiableArticle[] = [];
    const fuzzyMembers: ClassifiableArticle[] = [];

    for (let otherIndex = index + 1; otherIndex < articles.length; otherIndex += 1) {
      if (used[otherIndex]) continue;

      const other = articles[otherIndex];
      if (!other) continue;

      if (exactKey && normalizeForCompare(other.title) === exactKey) {
        exactMembers.push(other);
      } else if (titleSimilarity(current.title, other.title) >= 0.6) {
        fuzzyMembers.push(other);
      }
    }

    const members = exactMembers.length > 0 ? exactMembers : fuzzyMembers;
    if (members.length === 0) {
      used[index] = true;
      continue;
    }

    const method: ClusterMethod = exactMembers.length > 0 ? "exact" : "title";
    const group = [current, ...members];
    for (const member of members) {
      const position = articles.findIndex((article) => article.id === member.id);
      if (position >= 0) used[position] = true;
    }
    used[index] = true;
    clusters.push({ key: current.id, method, members: group });
  }

  return clusters;
}
