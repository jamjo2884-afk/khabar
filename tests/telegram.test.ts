import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildOneLine,
  buildOneLineDigest,
  buildSimpleText,
  cleanMarkdown,
  splitSentences,
  toShortParagraphs,
} from "../src/lib/telegram.ts";

test("نشانه‌های مارک‌داون پاک می‌شود", () => {
  assert.equal(cleanMarkdown("# تیتر **مهم**\n\nمتن [پیوند](https://example.com) است."), "تیتر مهم\n\nمتن پیوند است.");
});

test("جمله‌ها جدا می‌شوند", () => {
  assert.deepEqual(splitSentences("جمله یک. جمله دو؟ جمله سه!"), ["جمله یک.", "جمله دو؟", "جمله سه!"]);
});

test("خبر تک‌خطی تیتر و نخستین جمله لید را دارد", () => {
  const line = buildOneLine({
    title: "عنوان منبع",
    url: "https://example.com/a",
    feedTitle: "خبرگزاری",
    rewrite: "# برف در راه است\nصبح فردا **برف** می‌بارد. جاده‌ها لغزنده می‌شوند.\n\nمتن ادامه.",
  });
  assert.equal(line, "برف در راه است؛ صبح فردا برف می‌بارد.");
  assert.ok(!line.includes("\n"));
});

test("بدون تیتر انتخاب‌شده، عنوان منبع و نخستین جمله متن یک خط می‌شود", () => {
  const line = buildOneLine({
    title: "اولویت کادر فنی",
    url: "https://example.com/b",
    feedTitle: null,
    rewrite: "مربی گفت تمرین سبک است. فردا بازی مهم است.",
  });
  assert.equal(line, "اولویت کادر فنی؛ مربی گفت تمرین سبک است.");
});

test("فهرست تک‌خطی شماره‌دار است", () => {
  const digest = buildOneLineDigest([
    { title: "خبر یک", url: "https://example.com/1", feedTitle: null, rewrite: "لید یک." },
    { title: "خبر دو", url: "https://example.com/2", feedTitle: null, rewrite: "لید دو." },
  ]);
  assert.equal(digest, "1. خبر یک؛ لید یک.\n2. خبر دو؛ لید دو.");
});

test("پاراگراف بلند به پاراگراف‌های دو جمله‌ای تقسیم می‌شود", () => {
  assert.deepEqual(toShortParagraphs(["یک. دو. سه. چهار. پنج."]), ["یک. دو.", "سه. چهار.", "پنج."]);
});

test("تیتر انتخاب‌شده از بند اول جدا می‌شود و لید می‌ماند", () => {
  const text = buildSimpleText({
    title: "عنوان منبع",
    url: "https://example.com/c",
    feedTitle: null,
    rewrite: "# تیتر نهایی\nلید باقی می‌ماند و حذف نمی‌شود.\n\nبند دوم متن.",
  });
  assert.equal(text, ["تیتر نهایی", "لید باقی می‌ماند و حذف نمی‌شود.", "بند دوم متن.", "منبع: https://example.com/c"].join("\n\n"));
});

test("بازنویسی خالی: تیتر می‌ماند و متن خالی خطا نمی‌دهد", () => {
  const text = buildSimpleText({
    title: "فقط تیتر",
    url: "https://example.com/d",
    feedTitle: "منبع",
    rewrite: null,
  });
  assert.equal(text, "فقط تیتر\n\nمنبع: منبع — https://example.com/d");
  assert.equal(buildOneLine({ title: "فقط تیتر", url: "https://example.com/d", feedTitle: null, rewrite: null }), "فقط تیتر");
});

test("جمله تکراری با تیتر، دوبار در تک‌خطی نمی‌آید", () => {
  const line = buildOneLine({
    title: "برف در راه است",
    url: "https://example.com/e",
    feedTitle: null,
    rewrite: "برف در راه است و جاده‌ها لغزنده‌اند.",
  });
  assert.equal(line, "برف در راه است");
});

test("خبر ساده تیتر، بند کوتاه و منبع را دارد", () => {
  const text = buildSimpleText({
    title: "عنوان منبع",
    url: "https://example.com/a",
    feedTitle: "ایرنا",
    rewrite: "# قیمت طلا بالا رفت\nقیمت طلا امروز افزایش یافت. کارشناسان می‌گویند بازار آرام است. فردا هم روند ادامه دارد.\n\nاین خبر را ایرنا منتشر کرد.",
  });
  assert.equal(
    text,
    [
      "قیمت طلا بالا رفت",
      "قیمت طلا امروز افزایش یافت. کارشناسان می‌گویند بازار آرام است.",
      "فردا هم روند ادامه دارد.",
      "این خبر را ایرنا منتشر کرد.",
      "منبع: ایرنا — https://example.com/a",
    ].join("\n\n"),
  );
});
