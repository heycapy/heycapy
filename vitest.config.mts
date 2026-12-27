import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["node_modules", ".next"],
    },
    projects: [
      {
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["tests/unit/**/*.test.{ts,tsx}"],
        },
      },
      {
        // Real code against a throwaway SQLite database per test file
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["tests/integration/setup.ts"],
        },
      },
      {
        // Only the app's plain logic: screens need a phone or a simulator
        test: {
          name: "mobile",
          environment: "node",
          include: ["apps/mobile/tests/**/*.test.ts"],
          alias: { "@": import.meta.dirname + "/apps/mobile/src" },
        },
      },
    ],
  },
  resolve: {
    alias: {
      "@": import.meta.dirname + "/src",
    },
  },
});
