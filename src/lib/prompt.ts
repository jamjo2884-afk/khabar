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

/** پرامپت ترکیب چند خبر را می‌سازد. خروجی یک خبر واحد است. */
export function composeMergePrompt(blocks: string, parts: PromptParts): string {

  const sections: string[] = [
    "خبرهای زیر را در یک خبر واحد و منسجم به فارسی ترکیب کن و فقط خروجی نهایی را بنویس.",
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
    "## قواعد ترکیب",
    "- خبرها درباره یک موضوع‌اند؛ خبر واحد را به ترتیب اهمیت اطلاعات بنویس و لید، مهم‌ترین نکته مشترک را بگوید.",
    "- نکته تکراری بین منبع‌ها را فقط یک بار بیاور؛ جزئیات تازه از هر منبع را در جای درستش اضافه کن.",
    "- اگر منبع‌ها در عدد یا جزئیات اختلاف دارند، حدس نزن؛ هر دو را با انتساب روشن به منبع بیاور.",
    "- نام منبع‌ها را در متن نیاور؛ متن نهایی یک خبر مستقل است.",
    "",
    "## قواعد سخت‌گیرانه",
    "- هیچ عدد، نام، تاریخ یا نقل‌قول تازه‌ای اضافه نکن.",
    "- هر عدد و نام باید در یکی از متن‌های منبع باشد.",
    "- اگر بخشی از منبع‌ها روشن نیست، آن را حذف کن و حدس نزن.",
    "- عنوان و ساختار را از قالب بگیر.",
    "",
    "## منابع",
    blocks,
  ];

  return sections.join("\n");
}
