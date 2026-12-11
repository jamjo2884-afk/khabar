import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPICS } from "../src/lib/classify.ts";
import { NO_TOPIC, topicColor } from "../src/lib/topics.ts";

test("یک موضوع همیشه یک رنگ دارد", () => {
  assert.equal(topicColor("اقتصاد"), topicColor("اقتصاد"));
  assert.equal(topicColor("ورزش"), topicColor("ورزش"));
});

test("رنگ موضوع از رنگ‌های آماده است", () => {
  assert.ok(topicColor("اقتصاد").startsWith("bg-"));
  assert.ok(topicColor("سیاست").includes("text-"));
});

test("هر دسته رنگ یکتای خودش را دارد", () => {
  const all = [...TOPICS, NO_TOPIC];
  const colors = new Set(all.map(topicColor));
  assert.equal(colors.size, all.length);
});

test("موضوع ناشناخته رنگ بدون دسته می‌گیرد", () => {
  assert.equal(topicColor("ناموجود"), topicColor(NO_TOPIC));
});
