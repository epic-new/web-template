import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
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
    // Files run in parallel, each in its own process. Keep "forks": the test
    // database is `file::memory:?cache=shared`, shared by everything in one
    // process, so threads would let files write into each other's database.
    pool: "forks",
    include: [
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/*.unit.ts",
      "**/*.integration.ts",
    ],
    exclude: [
      "**/node_modules/**",
      "**/.worktrees/**",
      "**/dist/**",
      "**/.next/**",
      "**/test-results/**",
    ],
  },
});
