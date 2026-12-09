export const MAX_PROMPT_TEXT = 40_000;

export interface PromptInput {
  text: string;
  title?: string | null;
}

export interface PromptParts {
  styleGuide: string;
  template: string;
  instructions: string;
}

/** پرامپت بازنویسی را از منبع و تنظیمات می‌سازد. تابع خالص است. */
export function composePrompt(input: PromptInput, parts: PromptParts): string {
  const source = input.text.trim().slice(0, MAX_PROMPT_TEXT);
  const title = input.title?.trim();

  const sections: string[] = [
    "متن خبری زیر را به فارسی بازنویسی کن و فقط خروجی نهایی را بنویس.",
    "",
    "## راهنمای سبک",
    parts.styleGuide,
    "",
    "## قالب خروجی",
    parts.template,
    "",
    "## دستورهای سفارشی",
    parts.instructions,
    "",
    "## قواعد سخت‌گیرانه",
    "- هیچ عدد، نام، تاریخ یا نقل‌قول تازه‌ای اضافه نکن.",
    "- هر عدد و نام باید در متن منبع باشد.",
    "- اگر بخشی از منبع روشن نیست، آن را حذف کن و حدس نزن.",
    "- عنوان و ساختار را از قالب بگیر.",
  ];

  if (title) {
    sections.push("", "## عنوان پیشنهادی", title);
  }

  sections.push("", "## متن منبع", source);

  return sections.join("\n");
}
