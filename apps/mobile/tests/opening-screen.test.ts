import { expect, it } from "vitest";
import { expo } from "../app.json";
import { DEFAULT_THEME } from "@/theme/constants";
import { THEMES } from "@/theme/themes";

const background = (id: string) => THEMES.find((theme) => theme.id === id)?.colors.background;

const opening = expo.plugins
  .filter((plugin) => Array.isArray(plugin))
  .find(([name]) => name === "expo-splash-screen")?.[1];

it("opens on the background of the capy theme, or of the default theme on a dark phone", () => {
  expect(opening).toMatchObject({
    backgroundColor: background("capy"),
    dark: { backgroundColor: background(DEFAULT_THEME) },
  });
});
