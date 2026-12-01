import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

const envFile = new URL("../.env", import.meta.url);
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

const testDatabaseUrl = new URL(process.env.DATABASE_URL);
testDatabaseUrl.pathname += "_test";
process.env.DATABASE_URL = testDatabaseUrl.href;

export default defineConfig({
  test: {
    fileParallelism: false,
    globalSetup: "./tests/globalSetup.ts",
    restoreMocks: true,
    setupFiles: "./tests/setup.ts",
  },
});
