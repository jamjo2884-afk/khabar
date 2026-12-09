import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_PROMPT_TEXT, composePrompt } from "../src/lib/prompt.ts";

const parts = { styleGuide: "سبک کوتاه", template: "قالب خبری", instructions: "بدون حدس" };

test("همه بخش‌ها در پرامپت می‌آیند", () => {
  const prompt = composePrompt({ text: "متن منبع خبر", title: "عنوان خبر" }, parts);

  assert.ok(prompt.includes("سبک کوتاه"));
  assert.ok(prompt.includes("قالب خبری"));
  assert.ok(prompt.includes("بدون حدس"));
  assert.ok(prompt.includes("عنوان خبر"));
  assert.ok(prompt.includes("## متن منبع\nمتن منبع خبر"));
});

test("بدون عنوان، بخش عنوان ساخته نمی‌شود", () => {
  const prompt = composePrompt({ text: "متن" }, parts);
  assert.ok(!prompt.includes("## عنوان پیشنهادی"));
});

test("متن منبع طولانی کوتاه می‌شود", () => {
  const prompt = composePrompt({ text: "ا".repeat(MAX_PROMPT_TEXT + 5000) }, parts);
  assert.ok(prompt.length < MAX_PROMPT_TEXT + 1000);
});
