import { describe, expect, it } from "vitest";

import { RateLimitModel } from "../rate-limit";

describe("RateLimitModel", () => {
  const rule = { windowMs: 60_000, max: 2 };

  it("allows up to max attempts in a window, then refuses until it passes", async () => {
    const start = 1_000_000;

    expect(await RateLimitModel.consume("k", rule, start)).toBe(true);
    expect(await RateLimitModel.consume("k", rule, start + 1)).toBe(true);
    expect(await RateLimitModel.consume("k", rule, start + 2)).toBe(false);
    expect(await RateLimitModel.consume("other", rule, start + 2)).toBe(true);
    expect(await RateLimitModel.consume("k", rule, start + 1 + rule.windowMs)).toBe(true);
  });
});
