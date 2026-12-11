import { test } from "node:test";
import assert from "node:assert/strict";
import { toVersionDTO, MAX_VERSIONS } from "../src/lib/versions.ts";

const fmt = (d: Date) => d.toISOString();

function row(overrides: Partial<Parameters<typeof toVersionDTO>[0]> = {}) {
  return {
    id: "v1", text: "متن قبلی", model: "m1", provider: "p1",
    gatePassed: true, source: "rewrite",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

test("toVersionDTO برچسب و وضعیت فعلی را می‌دهد", () => {
  const dto = toVersionDTO(row(), "متن قبلی", fmt);
  assert.equal(dto.sourceLabel, "بازنویسی");
  assert.equal(dto.isCurrent, true);
  assert.equal(toVersionDTO(row(), "متن دیگر", fmt).isCurrent, false);
  assert.equal(toVersionDTO(row(), null, fmt).isCurrent, false);
});

test("toVersionDTO منبع ناشناخته را بازنویسی می‌خواند", () => {
  assert.equal(toVersionDTO(row({ source: "unknown" }), null, fmt).source, "rewrite");
  assert.equal(toVersionDTO(row({ source: "headlines" }), null, fmt).sourceLabel, "تیتر و لید");
});

test("سقف نسخه‌ها ۳۰ است", () => {
  assert.equal(MAX_VERSIONS, 30);
});
