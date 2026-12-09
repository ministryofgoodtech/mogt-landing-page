import assert from "node:assert/strict";
import test from "node:test";
import { planRateLimited } from "./plan-rate.ts";

test("a new enquiry is limited after eight attempts in ten minutes", () => {
  const key = `test-${Date.now()}`;
  const now = Date.now();
  for (let i = 0; i < 8; i++) assert.equal(planRateLimited(key, 8, now + i), false);
  assert.equal(planRateLimited(key, 8, now + 8), true);
});

test("the limit releases after the window", () => {
  const key = `later-${Date.now()}`;
  const now = Date.now();
  for (let i = 0; i < 8; i++) planRateLimited(key, 8, now);
  assert.equal(planRateLimited(key, 8, now + 10 * 60 * 1000), false);
});
