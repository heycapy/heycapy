import Storage from "expo-sqlite/kv-store";
import { DEFAULT_THEME, THEME_STORAGE_KEY } from "./constants";
import { THEMES, type Theme, type ThemeId } from "./themes";

const find = (id: string | null) => THEMES.find((theme) => theme.id === id);

export function savedTheme(): Theme {
  const theme = find(Storage.getItemSync(THEME_STORAGE_KEY)) ?? find(DEFAULT_THEME);
  if (!theme) throw new Error("the default theme is missing");
  return theme;
}

export function saveTheme(id: ThemeId): void {
  Storage.setItemSync(THEME_STORAGE_KEY, id);
}
