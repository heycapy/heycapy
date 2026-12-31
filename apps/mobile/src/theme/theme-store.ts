import Storage from "expo-sqlite/kv-store";
import { PHONE_THEMES, SCHEME_THEMES_STORAGE_KEY, THEME_STORAGE_KEY } from "./constants";
import { THEMES, type Theme } from "./themes";

type Scheme = Theme["scheme"];

export type ThemeChoice = {
  // Stays whatever the phone does; none while the app matches the phone
  fixed: Theme | null;
  // Picked for when the phone is dark and for when it is light
  byScheme: Partial<Record<Scheme, Theme>>;
};

const find = (id: unknown) => THEMES.find((theme) => theme.id === id);
const otherScheme = (scheme: Scheme): Scheme => (scheme === "dark" ? "light" : "dark");

function savedPick(scheme: Scheme): Theme | undefined {
  try {
    const saved: unknown = JSON.parse(Storage.getItemSync(SCHEME_THEMES_STORAGE_KEY) ?? "null");
    const theme = find(typeof saved === "object" && saved ? Reflect.get(saved, scheme) : undefined);
    return theme?.scheme === scheme ? theme : undefined;
  } catch {
    return undefined;
  }
}

export const savedThemes = (): ThemeChoice => ({
  fixed: find(Storage.getItemSync(THEME_STORAGE_KEY)) ?? null,
  byScheme: { dark: savedPick("dark"), light: savedPick("light") },
});

export function saveThemes({ fixed, byScheme: { dark, light } }: ThemeChoice): void {
  if (fixed) Storage.setItemSync(THEME_STORAGE_KEY, fixed.id);
  else Storage.removeItemSync(THEME_STORAGE_KEY);
  Storage.setItemSync(
    SCHEME_THEMES_STORAGE_KEY,
    JSON.stringify({ dark: dark?.id, light: light?.id })
  );
}

// Until one is picked for this side, the partner of the one picked for the other
export function themeFor({ byScheme }: ThemeChoice, scheme: Scheme): Theme {
  const theme =
    byScheme[scheme] ?? find(byScheme[otherScheme(scheme)]?.partner) ?? find(PHONE_THEMES[scheme]);
  if (!theme) throw new Error(`the ${scheme} theme is missing`);
  return theme;
}

export const withTheme = (choice: ThemeChoice, theme: Theme): ThemeChoice =>
  choice.fixed
    ? { ...choice, fixed: theme }
    : { ...choice, byScheme: { ...choice.byScheme, [theme.scheme]: theme } };

export function matchingPhone(choice: ThemeChoice, on: boolean, shown: Theme): ThemeChoice {
  if (!on) return { ...choice, fixed: shown };
  return withTheme({ ...choice, fixed: null }, shown);
}
