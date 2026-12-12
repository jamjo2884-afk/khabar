import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyHeadlineSuggestion,
  composeHeadlinePrompt,
  parseChosenHeadline,
  parseHeadlineSuggestions,
} from "../src/lib/headlines.ts";

test("پرامپت سه پیشنهاد و خروجی JSON می‌خواهد", () => {
  const prompt = composeHeadlinePrompt({ text: "متن خبر آزمایشی", title: "عنوان منبع" });

  assert.ok(prompt.includes("سه پیشنهاد"));
  assert.ok(prompt.includes('"title"'));
  assert.ok(prompt.includes('"lead"'));
  assert.ok(prompt.includes("عنوان منبع"));
  assert.ok(prompt.includes("متن خبر آزمایشی"));
});

test("خروجی JSON مدل به سه پیشنهاد تبدیل می‌شود", () => {
  const raw = [
    "```json",
    '[{"title":"تیتر یک","lead":"لید یک."},{"title":"تیتر دو","lead":"لید دو."},',
    '{"title":"تیتر سه","lead":"لید سه."},{"title":"تیتر چهار","lead":"لید چهار."}]',
    "```",
  ].join("\n");

  assert.deepEqual(parseHeadlineSuggestions(raw), [
    { title: "تیتر یک", lead: "لید یک." },
    { title: "تیتر دو", lead: "لید دو." },
    { title: "تیتر سه", lead: "لید سه." },
  ]);
});

test("پیشنهاد خالی یا تکراری حذف می‌شود", () => {
  const raw = '[{"title":"","lead":"لید"},{"title":"تکراری","lead":"لید یک"},{"title":"تکراری","lead":"لید دو"}]';

  assert.deepEqual(parseHeadlineSuggestions(raw), [{ title: "تکراری", lead: "لید یک" }]);
});

test("پاسخ نامعتبر آرایه خالی می‌دهد", () => {
  assert.deepEqual(parseHeadlineSuggestions("پ پاسخی نیست"), []);
  assert.deepEqual(parseHeadlineSuggestions('{"title":"x","lead":"y"}'), []);
});

test("تیتر و لید انتخاب‌شده جای بند اول بازنویسی می‌نشیند", () => {
  const rewrite = "# تیتر قبلی\nلید قبلی.\n\nبند دوم متن.\n\nبند پایانی.";
  const suggestion = { title: "تیتر تازه", lead: "لید تازه." };

  assert.equal(
    applyHeadlineSuggestion(rewrite, suggestion),
    "# تیتر تازه\nلید تازه.\n\nبند دوم متن.\n\nبند پایانی.",
  );
});

test("تیتر و لید انتخاب‌شده از ابتدای بازنویسی خوانده می‌شود", () => {
  const rewrite = "# تیتر تازه\nلید تازه.\n\nبند دوم متن.";
  assert.deepEqual(parseChosenHeadline(rewrite), { title: "تیتر تازه", lead: "لید تازه." });
  assert.deepEqual(parseChosenHeadline("# تیتر تازه\n\nلید تازه.\n\nبند دوم."), { title: "تیتر تازه", lead: "لید تازه." });
});

test("بدون تیتر مارک‌داون، تیتر انتخاب‌شده خوانده نمی‌شود", () => {
  assert.equal(parseChosenHeadline("تیتر ساده\n\nمتن."), null);
  assert.equal(parseChosenHeadline(null), null);
  assert.equal(parseChosenHeadline(""), null);
});

test("بدون تیتر مارک‌داون، بند اول ساده جایگزین می‌شود", () => {
  const rewrite = "تیتر قبلی\n\nلید قبلی. ادامه لید.\n\nبند دوم.";

  assert.equal(
    applyHeadlineSuggestion(rewrite, { title: "تیتر تازه", lead: "لید تازه." }),
    "# تیتر تازه\nلید تازه.\n\nبند دوم.",
  );
});
