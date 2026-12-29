import Storage from "expo-sqlite/kv-store";
import { PHONE_THEMES, THEME_STORAGE_KEY } from "./constants";
import { THEMES, type Theme } from "./themes";

const find = (id: string | null) => THEMES.find((theme) => theme.id === id);

export function phoneTheme(scheme: Theme["scheme"]): Theme {
  const theme = find(PHONE_THEMES[scheme]);
  if (!theme) throw new Error(`the ${scheme} theme is missing`);
  return theme;
}

export const savedTheme = (): Theme | null => find(Storage.getItemSync(THEME_STORAGE_KEY)) ?? null;

export function saveTheme(theme: Theme | null): void {
  if (theme) Storage.setItemSync(THEME_STORAGE_KEY, theme.id);
  else Storage.removeItemSync(THEME_STORAGE_KEY);
}
