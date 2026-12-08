import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
  ]),
  {
    rules: {
      "no-console": "error",
      "no-debugger": "error",
      "no-var": "error",
      "prefer-const": "error",
      eqeqeq: ["error", "always"],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["pixelarticons", "pixelarticons/*", "lucide-react", "lucide-react/*"],
              message:
                "Use <Icon name> from @/components/ui/Icon; icon sets live in ui/icon-sets/.",
            },
            {
              group: ["sonner"],
              message:
                "Use notify from @/components/ui/notify so every toast looks and behaves the same.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/core/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*"],
              message: "Core cannot import the app; the app imports core.",
            },
            {
              group: ["react", "react/*", "react-dom", "react-dom/*", "next", "next/*"],
              message: "Core has no UI or framework code, so every platform can run it.",
            },
            {
              group: ["drizzle-orm", "drizzle-orm/*", "better-sqlite3", "node:*"],
              message: "Core has no database or Node APIs; a platform passes them in.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/ui/icon-sets/*.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["src/components/ui/notify.tsx", "src/components/providers/ThemeProvider.tsx"],
    rules: { "no-restricted-imports": "off" },
  },
]);

export default eslintConfig;
