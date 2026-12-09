import type { GateResultDTO } from "./types";

const DIGIT_MAP: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (char) => DIGIT_MAP[char] ?? char).replace(/٫/g, ".");
}

function normalize(source: string): string {
  return normalizeDigits(source)
    .replace(/\u200c/g, " ")
    .replace(/[.,;:!?؟؛،«»"'()\[\]{}…—–-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const MIN_SENTENCE_LENGTH = 15;
const SUPPORT_RATIO = 0.6;

const STOP_WORDS = new Set([
  "و",
  "در",
  "به",
  "از",
  "که",
  "این",
  "آن",
  "را",
  "با",
  "برای",
  "است",
  "شد",
  "شده",
  "می",
  "هم",
  "یا",
  "بر",
  "تا",
  "نیز",
]);

function words(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));
}

function isHeading(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("#") || trimmed.startsWith("==") || trimmed.length < MIN_SENTENCE_LENGTH;
}

function splitSentences(text: string): string[] {
  return text
    .split(/[.!?؟…؛\n]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !isHeading(part));
}

function numberTokens(text: string): string[] {
  const normalized = normalizeDigits(text).replace(/[٬,]/g, "").replace(/\.(?=\d{3}\b)/g, "");
  const matches = normalized.match(/\d+(?:\.\d+)?/g) ?? [];
  return matches.map((item) => item.replace(/\.0+$/, ""));
}

/**
 * دروازه تأیید: جمله‌ها و اعدادی که در متن منبع نیستند را علامت می‌زند.
 */
export function checkRewrite(rewrite: string, source: string): GateResultDTO {
  const sourceNormalized = normalize(source);
  const sourceNumbers = new Set(numberTokens(source));

  const unsupportedNumbers: string[] = [];
  for (const token of numberTokens(rewrite)) {
    if (!sourceNumbers.has(token)) unsupportedNumbers.push(token);
  }

  const sentences = splitSentences(rewrite);
  const unsupportedSentences: string[] = [];

  for (const sentence of sentences) {
    const tokens = words(sentence);
    if (tokens.length === 0) continue;

    let found = 0;
    for (const token of tokens) {
      if (sourceNormalized.includes(token)) found += 1;
    }

    if (found / tokens.length < SUPPORT_RATIO) {
      unsupportedSentences.push(sentence.slice(0, 200));
    }
  }

  const passed = unsupportedSentences.length === 0 && unsupportedNumbers.length === 0;

  return {
    passed,
    unsupportedSentences: unsupportedSentences.slice(0, 20),
    unsupportedNumbers: [...new Set(unsupportedNumbers)].slice(0, 20),
    checkedSentences: sentences.length,
  };
}

/** نتیجه ذخیره‌شده دروازه را می‌خواند؛ اگر معتبر نبود null می‌دهد. */
export function readStoredGate(json: string | null): GateResultDTO | null {
  if (!json) return null;

  try {
    const gate = JSON.parse(json) as Partial<GateResultDTO>;
    if (
      typeof gate.passed !== "boolean" ||
      !Array.isArray(gate.unsupportedSentences) ||
      !Array.isArray(gate.unsupportedNumbers)
    ) {
      return null;
    }

    const texts = (items: string[]): string[] => items.filter((item) => typeof item === "string");

    return {
      passed: gate.passed,
      unsupportedSentences: texts(gate.unsupportedSentences),
      unsupportedNumbers: texts(gate.unsupportedNumbers),
      checkedSentences: typeof gate.checkedSentences === "number" ? gate.checkedSentences : 0,
    };
  } catch {
    return null;
  }
}

/** نتیجه ذخیره‌شده را برمی‌گرداند و در نبود آن دوباره بررسی می‌کند. */
export function gateFor(article: {
  rewrite: string | null;
  rawText: string;
  gateJson: string | null;
}): GateResultDTO {
  return readStoredGate(article.gateJson) ?? checkRewrite(article.rewrite ?? "", article.rawText);
}

export function gateSummary(gate: GateResultDTO): string {
  if (gate.passed) return "همه جمله‌ها و اعداد با متن منبع سازگارند.";
  const parts: string[] = [];
  if (gate.unsupportedSentences.length > 0) {
    parts.push(`${gate.unsupportedSentences.length} جمله بدون پشتوانه در منبع`);
  }
  if (gate.unsupportedNumbers.length > 0) {
    parts.push(`اعداد ناموجود در منبع: ${gate.unsupportedNumbers.join("، ")}`);
  }
  return parts.join(" | ");
}
