import "server-only";

import { db } from "@/db";
import { authAttempt } from "@/db/schema";
import { lt, sql } from "drizzle-orm";

export interface RateLimitRule {
  windowMs: number;
  max: number;
}

// Counters older than this are dead weight; every window here is far shorter.
const RETAIN_MS = 24 * 60 * 60 * 1000;
// Pruning on a share of calls keeps the table bounded without a scan per call.
const PRUNE_EVERY = 100;

export class RateLimitModel {
  /**
   * Counts one attempt against `key` and says whether it is allowed. A
   * window starts at the first attempt and lasts `windowMs`; refused
   * attempts still count, so the returned count alone decides, however many
   * attempts land in the same millisecond. One upsert, so concurrent
   * attempts cannot both slip past `max`.
   */
  static async consume(
    key: string,
    rule: RateLimitRule,
    now = Date.now(),
  ): Promise<boolean> {
    const expired = sql`${authAttempt.windowStart} <= ${now - rule.windowMs}`;
    const [row] = await db
      .insert(authAttempt)
      .values({ key, count: 1, windowStart: now })
      .onConflictDoUpdate({
        target: authAttempt.key,
        set: {
          count: sql`CASE WHEN ${expired} THEN 1 ELSE ${authAttempt.count} + 1 END`,
          // Moves only when the window has expired, so only forward.
          windowStart: sql`CASE WHEN ${expired} THEN ${now} ELSE ${authAttempt.windowStart} END`,
        },
      })
      .returning({ count: authAttempt.count });

    if (Math.random() * PRUNE_EVERY < 1) await this.pruneExpired(now);
    return (row?.count ?? Number.POSITIVE_INFINITY) <= rule.max;
  }

  /** Deletes counters whose window started more than a day before `now`. */
  static async pruneExpired(now = Date.now()): Promise<number> {
    const removed = await db
      .delete(authAttempt)
      .where(lt(authAttempt.windowStart, now - RETAIN_MS))
      .returning({ key: authAttempt.key });
    return removed.length;
  }
}
