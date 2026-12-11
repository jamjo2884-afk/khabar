import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanMergeIds, mergedSourceBlocks, mergeValidationError, mergedTitleFor, mergedUrlFor, orderMergeSources } from "../src/lib/merge.ts";
import { composeMergePrompt } from "../src/lib/prompt.ts";

test("شناسه‌های تکراری و خالی در ترکیب حذف می‌شوند", () => {
  assert.deepEqual(cleanMergeIds([" a ", "", "a", "b", 3, null, "b"]), ["a", "b"]);
  assert.deepEqual(cleanMergeIds("a"), []);
  assert.deepEqual(cleanMergeIds(null), []);
});

test("ترتیب منبع‌ها همان ترتیب انتخاب کاربر است", () => {
  const items = [
    { id: "a", title: "الف" },
    { id: "b", title: "ب" },
    { id: "c", title: "ج" },
  ];

  assert.deepEqual(
    orderMergeSources(items, ["c", "a"]).map((item) => item.id),
    ["c", "a"],
  );
});

test("انتخاب نادرست برای ترکیب پیام خطا دارد", () => {
  assert.ok(
    mergeValidationError({ ids: ["a"], foundCount: 1, anyAlreadyMerged: false, anyEmptyText: false }),
  );
  assert.ok(
    mergeValidationError({ ids: ["a", "b"], foundCount: 1, anyAlreadyMerged: false, anyEmptyText: false }),
  );
  assert.ok(
    mergeValidationError({ ids: ["a", "b"], foundCount: 2, anyAlreadyMerged: true, anyEmptyText: false }),
  );
  assert.ok(
    mergeValidationError({ ids: ["a", "b"], foundCount: 2, anyAlreadyMerged: false, anyEmptyText: true }),
  );
  assert.equal(
    mergeValidationError({ ids: ["a", "b"], foundCount: 2, anyAlreadyMerged: false, anyEmptyText: false }),
    null,
  );
});

test("متن ترکیبی همه منبع‌ها و نشانی آن‌ها را دارد", () => {
  const text = mergedSourceBlocks([
    { id: "a", title: "عنوان الف", url: "https://example.com/a", rawText: "متن الف" },
    { id: "b", title: "عنوان ب", url: "https://example.com/b", rawText: "متن ب" },
  ]);

  assert.ok(text.includes("### منبع 1: عنوان الف"));
  assert.ok(text.includes("https://example.com/a"));
  assert.ok(text.includes("متن الف"));
  assert.ok(text.includes("### منبع 2: عنوان ب"));
  assert.ok(text.includes("متن ب"));
});

test("عنوان و نشانی مقاله ترکیبی ساخته می‌شود", () => {
  assert.equal(mergedTitleFor([{ title: "الف" }, { title: "ب" }]), "الف و ب");
  assert.equal(mergedUrlFor(["a", "b"]), "merged://a+b");
});

test("پرامپت ترکیب یک خبر واحد و بدون حدس می‌خواهد", () => {
  const blocks = mergedSourceBlocks([
    { id: "a", title: "عنوان الف", url: "https://example.com/a", rawText: "متن الف" },
    { id: "b", title: "عنوان ب", url: "https://example.com/b", rawText: "متن ب" },
  ]);
  const prompt = composeMergePrompt(
    blocks,
    { styleGuide: "لحن خبری", template: "# {عنوان}", instructions: "روان بنویس" },
  );

  assert.ok(prompt.includes("در یک خبر واحد"));
  assert.ok(prompt.includes("حدس نزن"));
  assert.ok(prompt.includes("عنوان الف"));
  assert.ok(prompt.includes("متن ب"));
});
