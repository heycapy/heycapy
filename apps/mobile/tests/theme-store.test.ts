import { beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_STORAGE_KEY } from "@/theme/constants";
import { phoneTheme, savedTheme, saveTheme } from "@/theme/theme-store";
import { THEMES } from "@/theme/themes";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
    removeItemSync: (key: string) => void saved.delete(key),
  },
}));
beforeEach(() => saved.clear());

describe("the theme kept on the phone", () => {
  it("is the one picked last", () => {
    for (const theme of THEMES) {
      saveTheme(theme);
      expect(savedTheme()).toBe(theme);
    }
  });

  it("is none before one is picked, or when a theme no longer exists", () => {
    expect(savedTheme()).toBeNull();
    saved.set(THEME_STORAGE_KEY, "retired-theme");
    expect(savedTheme()).toBeNull();
  });

  it("is forgotten when the app goes back to matching the phone", () => {
    saveTheme(THEMES[0]);
    saveTheme(null);
    expect(savedTheme()).toBeNull();
  });
});

it("matches the phone with gruvbox dark or gruvbox light", () => {
  expect(phoneTheme("dark").id).toBe("gruvbox-dark-2");
  expect(phoneTheme("light").id).toBe("gruvbox-light");
});
