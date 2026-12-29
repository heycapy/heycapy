import { expect, it } from "vitest";
import { expo } from "../app.json";
import { PHONE_THEMES } from "@/theme/constants";
import { THEMES } from "@/theme/themes";

const background = (id: string) => THEMES.find((theme) => theme.id === id)?.colors.background;

const opening = expo.plugins
  .filter((plugin) => Array.isArray(plugin))
  .find(([name]) => name === "expo-splash-screen")?.[1];

it("opens on the theme that matches the phone", () => {
  expect(opening).toMatchObject({
    backgroundColor: background(PHONE_THEMES.light),
    dark: { backgroundColor: background(PHONE_THEMES.dark) },
  });
});
