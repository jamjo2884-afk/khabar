import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRewrite, gateFor, readStoredGate } from "../src/lib/verify.ts";

const source =
  "شرکت نمونه در سال ۱۴۰۳ تعداد ۲۵۰ دستگاه تولید کرد. مدیرعامل از برنامه توسعه خبر داد.";

test("جمله‌های برگرفته از منبع قبول می‌شوند", () => {
  const gate = checkRewrite("شرکت نمونه در سال ۱۴۰۳ تعداد ۲۵۰ دستگاه تولید کرد.", source);
  assert.equal(gate.passed, true);
  assert.deepEqual(gate.unsupportedNumbers, []);
  assert.deepEqual(gate.unsupportedSentences, []);
});

test("عدد تازه در خروجی گرفته می‌شود", () => {
  const gate = checkRewrite("شرکت نمونه ۹۹۹ دستگاه تولید کرد.", source);
  assert.equal(gate.passed, false);
  assert.deepEqual(gate.unsupportedNumbers, ["999"]);
});

test("جمله بدون پشتوانه در منبع علامت می‌خورد", () => {
  const gate = checkRewrite(
    "بازار بورس امروز رشد چشمگیری داشت و سرمایه‌گذاران خارجی استقبال کردند.",
    source,
  );
  assert.equal(gate.passed, false);
  assert.ok(gate.unsupportedSentences.length > 0);
});

test("عنوان‌ها در بررسی جمله شمرده نمی‌شوند", () => {
  const gate = checkRewrite("# عنوان\n## زیرعنوان", source);
  assert.equal(gate.checkedSentences, 0);
  assert.equal(gate.passed, true);
});

test("نتیجه ذخیره‌شده دروازه خوانده می‌شود", () => {
  const stored = { passed: false, unsupportedSentences: ["x"], unsupportedNumbers: ["9"], checkedSentences: 1 };
  assert.deepEqual(readStoredGate(JSON.stringify(stored)), stored);
  assert.equal(readStoredGate("not-json"), null);
  assert.equal(readStoredGate(null), null);
});

test("gateFor در نبود نتیجه ذخیره‌شده دوباره بررسی می‌کند", () => {
  const gate = gateFor({ rewrite: "شرکت نمونه ۹۹۹ دستگاه تولید کرد.", rawText: source, gateJson: null });
  assert.equal(gate.passed, false);

  const stored = { passed: true, unsupportedSentences: [], unsupportedNumbers: [], checkedSentences: 0 };
  const fromStore = gateFor({ rewrite: "هر متنی", rawText: source, gateJson: JSON.stringify(stored) });
  assert.equal(fromStore.passed, true);
});
