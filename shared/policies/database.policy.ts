import type { DatabaseRowRecord } from "@/shared/models/database-table";

export interface DatabaseActor {
  id: string;
  role?: string | null;
}

export interface DatabaseInspectionContext {
  tableName: string;
}

export interface DatabaseModificationContext {
  tableName: string;
  environment: string | undefined;
}

const writableEnvironments = new Set(["development", "test"]);
const sensitiveTables = new Set([
  "user",
  "users",
  "session",
  "sessions",
  "account",
  "accounts",
  "verification",
  "verifications",
  "rate_limit",
  "auth_attempt",
]);
// Rows that are credentials: session tokens, password hashes, magic-link and
// verification tokens, and the auth rate-limit counters. An admin reading
// `verification` could take a pending magic-link token and sign in as any
// user, another admin included, with no impersonation trail.
const secretTables = new Set([
  "session",
  "sessions",
  "account",
  "accounts",
  "verification",
  "verifications",
  "rate_limit",
  "auth_attempt",
]);

function normalizeTableName(tableName: string): string {
  return tableName.trim().toLowerCase();
}

export class DatabasePolicy {
  static inspect(
    actor: DatabaseActor,
    records: readonly DatabaseRowRecord[],
    context?: DatabaseInspectionContext,
  ): boolean {
    void records;
    if (actor.role !== "admin") return false;
    return !context || !secretTables.has(normalizeTableName(context.tableName));
  }

  static modify(
    actor: DatabaseActor,
    records: readonly DatabaseRowRecord[],
    context: DatabaseModificationContext,
  ): boolean {
    void records;
    return actor.role === "admin" &&
      writableEnvironments.has(context.environment ?? "") &&
      !sensitiveTables.has(normalizeTableName(context.tableName));
  }
}
