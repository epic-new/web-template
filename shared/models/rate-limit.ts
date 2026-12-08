import "server-only";

import { db } from "@/db";
import { rateLimit } from "@/db/schema";
import { sql } from "drizzle-orm";

export interface RateLimitRule {
  windowMs: number;
  max: number;
}

export class RateLimitModel {
  /**
   * Counts one attempt against `key` and says whether it is allowed. The
   * window restarts once `windowMs` has passed since the last allowed
   * attempt. One upsert, so concurrent attempts cannot both slip past `max`.
   */
  static async consume(
    key: string,
    rule: RateLimitRule,
    now = Date.now(),
  ): Promise<boolean> {
    const expired = sql`${rateLimit.lastRequest} <= ${now - rule.windowMs}`;
    const [row] = await db
      .insert(rateLimit)
      .values({ id: crypto.randomUUID(), key, count: 1, lastRequest: now })
      .onConflictDoUpdate({
        target: rateLimit.key,
        set: {
          count: sql`CASE WHEN ${expired} THEN 1 WHEN ${rateLimit.count} >= ${rule.max} THEN ${rateLimit.count} ELSE ${rateLimit.count} + 1 END`,
          lastRequest: sql`CASE WHEN ${expired} OR ${rateLimit.count} < ${rule.max} THEN ${now} ELSE ${rateLimit.lastRequest} END`,
        },
      })
      .returning({ lastRequest: rateLimit.lastRequest });
    // Only an allowed attempt moves lastRequest to now.
    return row?.lastRequest === now;
  }
}
