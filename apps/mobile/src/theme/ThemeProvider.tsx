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
import { phoneTheme, savedTheme, saveTheme } from "./theme-store";
import type { Colors, Theme } from "./themes";

type ThemeContext = {
  theme: Theme;
  matchesPhone: boolean;
  setTheme: (theme: Theme) => void;
  matchPhone: () => void;
};

const Context = createContext<ThemeContext | null>(null);

export function useTheme(): ThemeContext {
  const value = use(Context);
  if (!value) throw new Error("useTheme needs a ThemeProvider above it");
  return value;
}

export const useColors = (): Colors => useTheme().theme.colors;

export function ThemeProvider({ children }: PropsWithChildren) {
  const [picked, setPicked] = useState(savedTheme);
  const phoneScheme = useColorScheme();
  const theme = picked ?? phoneTheme(phoneScheme ?? "dark");
  const { scheme, colors } = theme;
  const matchesPhone = picked === null;

  // What the phone draws itself: messages, the keyboard and menus
  useLayoutEffect(
    () => Appearance.setColorScheme(matchesPhone ? "auto" : scheme),
    [matchesPhone, scheme]
  );

  // What shows behind the screens, such as while the keyboard moves
  useEffect(() => void setBackgroundColorAsync(colors.background), [colors.background]);

  function pick(next: Theme | null) {
    setPicked(next);
    saveTheme(next);
  }

  return (
    <Context value={{ theme, matchesPhone, setTheme: pick, matchPhone: () => pick(null) }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {children}
    </Context>
  );
}
