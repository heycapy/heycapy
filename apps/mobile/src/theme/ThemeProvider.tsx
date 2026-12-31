import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { Appearance, useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import { setBackgroundColorAsync } from "expo-system-ui";
import {
  matchingPhone,
  savedThemes,
  saveThemes,
  themeFor,
  withTheme,
  type ThemeChoice,
} from "./theme-store";
import type { Colors, Theme } from "./themes";

type ThemeContext = {
  theme: Theme;
  // What the app shows while the phone is dark or light
  themeOf: (scheme: Theme["scheme"]) => Theme;
  matchesPhone: boolean;
  setMatchesPhone: (on: boolean) => void;
  setTheme: (theme: Theme) => void;
  // Shown at once, whatever the phone is set to
  keepTheme: (theme: Theme) => void;
};

const Context = createContext<ThemeContext | null>(null);

export function useTheme(): ThemeContext {
  const value = use(Context);
  if (!value) throw new Error("useTheme needs a ThemeProvider above it");
  return value;
}

export const useColors = (): Colors => useTheme().theme.colors;

export function ThemeProvider({ children }: PropsWithChildren) {
  const [choice, setChoice] = useState(savedThemes);
  const phoneScheme = useColorScheme();
  const themeOf = (scheme: Theme["scheme"]) => choice.fixed ?? themeFor(choice, scheme);
  const theme = themeOf(phoneScheme === "light" ? "light" : "dark");
  const { scheme, colors } = theme;
  const matchesPhone = choice.fixed === null;

  // What the phone draws itself: messages, the keyboard and menus
  useLayoutEffect(
    () => Appearance.setColorScheme(matchesPhone ? "auto" : scheme),
    [matchesPhone, scheme]
  );

  // What shows behind the screens, such as while the keyboard moves
  useEffect(() => void setBackgroundColorAsync(colors.background), [colors.background]);

  function choose(next: ThemeChoice) {
    setChoice(next);
    saveThemes(next);
  }

  return (
    <Context
      value={{
        theme,
        themeOf,
        matchesPhone,
        setMatchesPhone: (on) => choose(matchingPhone(choice, on, theme)),
        setTheme: (next) => choose(withTheme(choice, next)),
        keepTheme: (next) => choose(matchingPhone(choice, false, next)),
      }}
    >
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {children}
    </Context>
  );
}
