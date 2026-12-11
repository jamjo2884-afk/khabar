import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTopicFilter, clusterArticles, detectArticleType, detectTopic, titleSimilarity } from "../src/lib/classify.ts";

test("detects BBC-style article URLs as news", () => {
  assert.equal(
    detectArticleType(
      "https://www.bbc.com/persian/articles/cnvk11",
      "رئیس جمهور لبنان حکم ارجاع پرونده را امضا کرد",
      "متن کامل خبر ...",
    ),
    "خبر",
  );
});

test("detects interview from URL segment", () => {
  assert.equal(detectArticleType("https://example.com/interview/123", "گفتگو", "متن"), "مصاحبه");
});

test("detects report from title when URL has no signal", () => {
  assert.equal(detectArticleType("https://example.com/a/1", "گزارشی از بازار تهران", "متن"), "گزارش");
});

test("title similarity is high for near-identical Persian titles", () => {
  const score = titleSimilarity(
    "رئیس‌جمهور لبنان حکم ارجاع پرونده مواد منفجره حزب‌الله را امضا کرد",
    "رئیس جمهور لبنان حکم ارجاع پرونده مواد منفجره حزب الله را امضا کرد",
  );
  assert.ok(score >= 0.85, `score=${score}`);
});

test("title similarity is low for unrelated titles", () => {
  const score = titleSimilarity("تورم مواد غذایی در آبان بالا رفت", "تیم ملی فوتبال حریفان خود را شناخت");
  assert.ok(score < 0.4, `score=${score}`);
});

test("clusters exact duplicates and similar titles", () => {
  const clusters = clusterArticles([
    { id: "1", title: "خبر یکسان", topic: null, type: null },
    { id: "2", title: "خبر یکسان", topic: null, type: null },
    { id: "3", title: "" + "موضوع تازه کاملا متفاوت ورزش", topic: null, type: null },
    { id: "4", title: "موضوع تازه کاملا متفاوت ورزش امروز", topic: null, type: null },
    { id: "5", title: "اقتصاد و بازار امروز", topic: null, type: null },
  ]);

  assert.equal(clusters.length, 2);
  assert.equal(clusters[0]?.method, "exact");
  assert.equal(clusters[1]?.method, "title");
});

test("topic filter sorts by frequency and name", () => {
  const topics = buildTopicFilter([
    { id: "1", title: "الف", topic: "اقتصاد", type: null },
    { id: "2", title: "ب", topic: "ورزش", type: null },
    { id: "3", title: "ج", topic: "اقتصاد", type: null },
    { id: "4", title: "د", topic: null, type: null },
  ]);

  assert.deepEqual(topics, ["اقتصاد", "ورزش"]);
});

test("detects topic from Persian title keywords without AI", () => {
  assert.equal(detectTopic("https://example.com/a/1", "تیم ملی فوتبال در لیگ برتر قهرمان شد", "متن"), "ورزش");
  assert.equal(detectTopic("https://example.com/a/1", "تورم و قیمت دلار در بازار آزاد امروز", "متن"), "اقتصاد");
  assert.equal(detectTopic("https://example.com/a/1", "هوش مصنوعی اینترنت را سریع‌تر می‌کند", "متن"), "فناوری");
  assert.equal(detectTopic("https://example.com/a/1", "آب و هوا امروز صاف است", "متن"), null);
});

test("برف و باد ورزش نیست؛ موضوع عنوان بر متن غلبه دارد", () => {
  assert.equal(detectTopic("https://example.com/a/1", "بارش برف در محور قوچان درگز", "فوتبال و ورزش امروز"), "محیط زیست");
  assert.equal(detectTopic("https://example.com/a/1", "برف‌روبی جاده‌های کشور", "متن"), "محیط زیست");
});

test("متن فقط وقتی استفاده می‌شود که عنوان بی‌نتیجه باشد", () => {
  assert.equal(detectTopic("https://example.com/a/1", "خبر تازه منتشر شد", "تیم ملی فوتبال قهرمان شد"), "ورزش");
  assert.equal(detectTopic("https://example.com/a/1", "تورم و دلار امروز", "فوتبال و ورزش"), "اقتصاد");
});
