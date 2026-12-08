import { describe, expect, it } from "vitest";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { PostDB } from "@/lib/db-test";
import { RateLimitModel } from "../rate-limit";

describe("RateLimitModel", () => {
  const rule = { windowMs: 60_000, max: 2 };

  it("allows up to max attempts in a window, then refuses until it passes", async () => {
    const start = 1_000_000;

    expect(await RateLimitModel.consume("k", rule, start)).toBe(true);
    expect(await RateLimitModel.consume("k", rule, start + 1)).toBe(true);
    expect(await RateLimitModel.consume("k", rule, start + 2)).toBe(false);
    expect(await RateLimitModel.consume("other", rule, start + 2)).toBe(true);
    expect(await RateLimitModel.consume("k", rule, start + rule.windowMs)).toBe(true);
  });

  it("allows only max attempts when they all land in the same millisecond", async () => {
    const results = await Promise.all(
      Array.from({ length: 6 }, () => RateLimitModel.consume("burst", rule, 5_000_000)),
    );

    expect(results.filter(Boolean)).toHaveLength(rule.max);
  });

  it("prunes counters whose window started more than a day ago", async () => {
    const day = 24 * 60 * 60 * 1000;
    await RateLimitModel.consume("old", rule, 1_000);
    await RateLimitModel.consume("recent", rule, day);

    await expect(RateLimitModel.pruneExpired(day + 2_000)).resolves.toBe(1);
    await PostDB(db, schema, { auth_attempt: [{ key: "recent" }] });
  });
});
