import { defineConfig } from "vitest/config";

// Its own root: the repository's config runs the unit and integration projects instead of evals
export default defineConfig({
  resolve: {
    alias: {
      "@": import.meta.dirname + "/../src",
    },
  },
});
