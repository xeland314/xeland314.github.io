import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["e2e/**/*.e2e.ts"],
    globalSetup: "e2e/servidor.ts",
    testTimeout: 40_000,
    hookTimeout: 30_000,
    maxWorkers: 3, // un Chrome por archivo
  },
});
