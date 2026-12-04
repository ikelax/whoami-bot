import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // scripts/setup.ts only reads env vars and calls setUpTelegram from src/bot.ts.
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      thresholds: { 100: true },
    },
  },
});
