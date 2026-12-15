import type { TestProject } from "vitest/node";

declare module "vitest" {
  interface ProvidedContext {
    schemaStatements: string[];
  }
}

// Turns the Drizzle schema into CREATE statements once per run. Every test
// file runs them on its own in-memory database (vitest.setup.ts), instead of
// each file loading drizzle-kit and diffing the schema against an empty DB.
export default async function setup(project: TestProject) {
  const { generateSQLiteDrizzleJson, generateSQLiteMigration } = await import(
    "drizzle-kit/api"
  );
  const schema = await import("@/db/schema");
  const statements = await generateSQLiteMigration(
    await generateSQLiteDrizzleJson({}),
    await generateSQLiteDrizzleJson(schema),
  );
  // A process runs many files and keeps its database, so the tables may exist.
  project.provide(
    "schemaStatements",
    statements.map((statement) =>
      statement.replace(/^CREATE (TABLE|UNIQUE INDEX|INDEX) /, "CREATE $1 IF NOT EXISTS "),
    ),
  );
}
