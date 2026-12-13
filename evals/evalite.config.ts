import { defineConfig } from "evalite/config";

export default defineConfig({
  setupFiles: ["./setup.ts"],
  testTimeout: 60_000,
  // Provider rate limits, not the machine, bound how many cases can run at once
  maxConcurrency: 3,
});
