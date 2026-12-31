import { useState } from "react";
import { OptionGroup } from "@/components/ui/OptionGroup";
import {
  REPLACED_THEMES,
  THEME_SCHEME_OPTIONS,
  THEMES,
  type ThemeScheme,
} from "./settings-constants";
import { ThemePicker } from "./ThemePicker";

type ThemeTabsProps = { theme: string | undefined; onPick: (theme: string) => void };

export function ThemeTabs({ theme, onPick }: ThemeTabsProps) {
  const current = REPLACED_THEMES[theme ?? ""] ?? theme;
  const [scheme, setScheme] = useState<ThemeScheme>(
    () => THEMES.find(({ id }) => id === current)?.scheme ?? "dark"
  );
  return (
    <>
      <OptionGroup options={THEME_SCHEME_OPTIONS} value={scheme} onChange={setScheme} />
      <ThemePicker
        theme={current}
        onPick={onPick}
        themes={THEMES.filter((each) => each.scheme === scheme)}
      />
    </>
  );
}
