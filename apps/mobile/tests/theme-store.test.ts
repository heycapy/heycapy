import { beforeEach, describe, expect, it, vi } from "vitest";
import { SCHEME_THEMES_STORAGE_KEY, THEME_STORAGE_KEY } from "@/theme/constants";
import { matchingPhone, savedThemes, saveThemes, themeFor, withTheme } from "@/theme/theme-store";
import { THEMES, type ThemeId } from "@/theme/themes";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
    removeItemSync: (key: string) => void saved.delete(key),
  },
}));
beforeEach(() => saved.clear());

function theme(id: ThemeId) {
  const found = THEMES.find((each) => each.id === id);
  if (!found) throw new Error(`no ${id}`);
  return found;
}
const shown = (choice = savedThemes()) => [
  themeFor(choice, "dark").id,
  themeFor(choice, "light").id,
];

describe("while the app matches the phone", () => {
  it("is gruvbox dark or gruvbox light before one is picked", () => {
    expect(savedThemes().fixed).toBeNull();
    expect(shown()).toEqual(["gruvbox-dark-2", "gruvbox-light"]);
  });

  it("brings the partner of a picked theme along", () => {
    for (const each of THEMES) {
      const picked = withTheme(savedThemes(), each);
      const pair = each.scheme === "dark" ? [each.id, each.partner] : [each.partner, each.id];
      expect(shown(picked)).toEqual(pair);
    }
  });

  it("keeps a theme of its own for dark and for light", () => {
    saveThemes(withTheme(withTheme(savedThemes(), theme("nord")), theme("capy")));
    expect(shown()).toEqual(["nord", "capy"]);
    saveThemes(withTheme(savedThemes(), theme("dracula")));
    expect(shown()).toEqual(["dracula", "capy"]);
  });
});

describe("a theme that stays", () => {
  it("is the one on screen when matching is switched off, then the one picked last", () => {
    saveThemes(matchingPhone(savedThemes(), false, theme("nord")));
    expect(savedThemes().fixed?.id).toBe("nord");
    saveThemes(withTheme(savedThemes(), theme("midday")));
    expect(savedThemes().fixed?.id).toBe("midday");
  });

  it("can be one that doesn't fit the phone, and the other side keeps its own", () => {
    saveThemes(withTheme(savedThemes(), theme("nord")));
    saveThemes(matchingPhone(savedThemes(), false, theme("alucard")));
    expect(savedThemes().fixed?.id).toBe("alucard");
    saveThemes(matchingPhone(savedThemes(), true, theme("alucard")));
    expect(shown()).toEqual(["nord", "alucard"]);
  });

  it("is used for its own side when matching is switched on again", () => {
    saveThemes(withTheme(withTheme(savedThemes(), theme("nord")), theme("capy")));
    saveThemes(matchingPhone(savedThemes(), false, theme("nord")));
    saveThemes(withTheme(savedThemes(), theme("dracula")));
    saveThemes(matchingPhone(savedThemes(), true, theme("dracula")));
    expect(savedThemes().fixed).toBeNull();
    expect(shown()).toEqual(["dracula", "capy"]);
  });
});

it("ignores what it can't use: a removed theme, one for the wrong side and broken data", () => {
  saved.set(THEME_STORAGE_KEY, "melange");
  saved.set(SCHEME_THEMES_STORAGE_KEY, JSON.stringify({ dark: "melange", light: "nord" }));
  expect(savedThemes()).toEqual({ fixed: null, byScheme: {} });
  saved.set(SCHEME_THEMES_STORAGE_KEY, "{");
  expect(shown()).toEqual(["gruvbox-dark-2", "gruvbox-light"]);
});
