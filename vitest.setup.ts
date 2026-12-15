import "./vitest.env"; // MUST be first — sets DATABASE_URL=":memory:" before "@/db" is imported
import "@testing-library/jest-dom/vitest";
import { config } from "dotenv";
import { afterEach, beforeAll, beforeEach, inject, vi } from "vitest";

// Load .env for non-DB vars (BETTER_AUTH_SECRET, NEXT_PUBLIC_BASE_URL, …).
// DATABASE_URL stays ":memory:" from ./vitest.env: `.env` is loaded without
// override, and .env.test must not define DATABASE_URL (see vitest.env.ts).
config({ path: ".env", quiet: true });
config({ path: ".env.test", override: true, quiet: true });

import { sql } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

// Mock server-only package (used by Next.js server actions)
vi.mock("server-only", () => ({}));

// Set required environment variables for Better Auth
process.env.NEXT_PUBLIC_BASE_URL ??= "http://localhost:8080";
process.env.BETTER_AUTH_SECRET ??= "test-secret-key-for-testing-only-32-chars-min";

// Extract table names from Drizzle schema
const TABLE_SYMBOL = Symbol.for("drizzle:IsDrizzleTable");
const NAME_SYMBOL = Symbol.for("drizzle:Name");

const tableNames = Object.values(schema)
  .filter((t) => !!(t as unknown as Record<symbol, unknown>)?.[TABLE_SYMBOL])
  .map((t) => (t as unknown as Record<symbol, unknown>)[NAME_SYMBOL] as string);

// Create the schema before this file's tests. The statements come from
// vitest.global-setup.ts, generated once per run from the Drizzle schema.
beforeAll(async () => {
  for (const statement of inject("schemaStatements")) {
    await db.run(sql.raw(statement));
  }
});

// Clean all tables before each test
beforeEach(async () => {
  await db.run(sql`PRAGMA foreign_keys = OFF`);
  for (const name of tableNames) {
    await db.run(sql.raw(`DELETE FROM "${name}"`));
  }
  await db.run(sql`PRAGMA foreign_keys = ON`);
});

// React Testing Library hooks its cleanup into the file that first imports it,
// and the process runs many files: here every jsdom file gets the same hooks.
if (typeof document !== "undefined") {
  process.env.RTL_SKIP_AUTO_CLEANUP = "true";
  const { cleanup } = await import("@testing-library/react");
  beforeAll(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  });
  afterEach(() => cleanup());
}
