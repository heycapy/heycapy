import { Geist_400Regular } from "@expo-google-fonts/geist/400Regular";
import { Geist_600SemiBold } from "@expo-google-fonts/geist/600SemiBold";
import { Silkscreen_400Regular } from "@expo-google-fonts/silkscreen/400Regular";
import { Platform, type TextStyle } from "react-native";

export const FONT_FILES = { Geist_400Regular, Geist_600SemiBold, Silkscreen_400Regular };

const loaded = (fontFamily: keyof typeof FONT_FILES): TextStyle => ({ fontFamily });
const phoneMono: TextStyle = {
  fontFamily: Platform.select({ ios: "ui-monospace", default: "monospace" }),
};

export const FONT = {
  pixel: loaded("Silkscreen_400Regular"),
  sans: { regular: loaded("Geist_400Regular"), strong: loaded("Geist_600SemiBold") },
  mono: { regular: phoneMono, strong: { ...phoneMono, fontWeight: "600" } },
} satisfies Record<string, TextStyle | { regular: TextStyle; strong: TextStyle }>;
