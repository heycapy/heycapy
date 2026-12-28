import { createContext, use, useLayoutEffect, useState, type PropsWithChildren } from "react";
import { Appearance } from "react-native";
import { StatusBar } from "expo-status-bar";
import { savedTheme, saveTheme } from "./theme-store";
import type { Colors, Theme } from "./themes";

type ThemeContext = { theme: Theme; setTheme: (theme: Theme) => void };

const Context = createContext<ThemeContext | null>(null);

export function useTheme(): ThemeContext {
  const value = use(Context);
  if (!value) throw new Error("useTheme needs a ThemeProvider above it");
  return value;
}

export const useColors = (): Colors => useTheme().theme.colors;

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setTheme] = useState(savedTheme);
  const { scheme } = theme;

  // What the phone draws itself: messages, the keyboard and menus
  useLayoutEffect(() => Appearance.setColorScheme(scheme), [scheme]);

  function pick(next: Theme) {
    setTheme(next);
    saveTheme(next.id);
  }

  return (
    <Context value={{ theme, setTheme: pick }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {children}
    </Context>
  );
}
