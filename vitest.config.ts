import { defineConfig } from "vitest/config";
import path from "path";
import EnvironmentSequencer from "./shared/tests/vitest/environment.sequencer";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      "@/db/schema": path.resolve(
        __dirname,
        "app/admin/database/tests/database-schema.ts",
      ),
      "@": path.resolve(__dirname, "./"),
      "server-only": path.resolve(__dirname, "node_modules/server-only/empty.js"),
    },
  },
  test: {
    environment: "node",
    globalSetup: "./vitest.global-setup.ts",
    setupFiles: "./vitest.setup.ts",
    globals: true,
    // A few processes share the files, one file at a time in each. Keep "forks":
    // the test database is `file::memory:?cache=shared`, shared by everything in
    // one process, so threads would let files write into each other's database.
    pool: "forks",
    // Starting a process costs more than the tests of most files, so it is kept
    // and the runner cleans it between files. `--isolate` goes back to a process
    // per file, to check whether a failure comes from sharing one.
    isolate: false,
    runner: "./shared/tests/vitest/shared-worker.runner.ts",
    sequence: { sequencer: EnvironmentSequencer },
    include: [
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/*.unit.ts",
      "**/*.integration.ts",
    ],
    exclude: [
      "**/node_modules/**",
      "examples/**",
      "**/.worktrees/**",
      "**/dist/**",
      "**/.next/**",
      "**/test-results/**",
    ],
  },
});
