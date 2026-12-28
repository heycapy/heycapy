import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_THEME, THEME_STORAGE_KEY } from "@/theme/constants";
import { savedTheme, saveTheme } from "@/theme/theme-store";
import { THEMES } from "@/theme/themes";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

describe("the theme kept on the phone", () => {
  it("is the one picked last", () => {
    for (const theme of THEMES) {
      saveTheme(theme.id);
      expect(savedTheme()).toBe(theme);
    }
  });

  it("is the default before one is picked, or when a theme no longer exists", () => {
    expect(savedTheme().id).toBe(DEFAULT_THEME);
    saved.set(THEME_STORAGE_KEY, "retired-theme");
    expect(savedTheme().id).toBe(DEFAULT_THEME);
  });
});
