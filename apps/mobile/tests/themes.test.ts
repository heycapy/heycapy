import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bucketColor } from "@/buckets/color";
import { contrast, MIN_CONTRAST, MIN_SURFACE_CONTRAST, mix } from "@/theme/contrast";
import { THEMES, type Theme } from "@/theme/themes";
import { WEB_THEMES } from "@/theme/web-themes";

const root = join(import.meta.dirname, "../../..");
const css = readFileSync(join(root, "src/app/globals.css"), "utf8");
const webList = readFileSync(join(root, "src/components/layout/settings-constants.ts"), "utf8");

const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

function toRgb(color: string): number[] {
  if (color.startsWith("#")) return channels(color);
  const [, h, s, l] = (/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(color) ?? []).map(Number);
  if (h === undefined || s === undefined || l === undefined) throw new Error(`can't read ${color}`);
  const light = l / 100;
  const reach = (s / 100) * Math.min(light, 1 - light);
  return [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return 255 * (light - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  });
}

function webColor(id: string, name: string): number[] {
  const block = css.match(new RegExp(`\\[data-theme="${id}"\\]\\s*\\{([^}]*)\\}`))?.[1];
  const value = block?.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1];
  if (!value) throw new Error(`no --${name} for ${id} in globals.css`);
  return toRgb(value);
}

function expectSame(hex: string, web: number[], what: string) {
  channels(hex).forEach((value, index) =>
    expect(Math.abs(value - (web[index] ?? NaN)), what).toBeLessThanOrEqual(1)
  );
}

const byId = <T extends { id: string }>(themes: readonly T[]) =>
  themes.map((theme) => [theme.id, theme] as const);

describe("the web app's themes", () => {
  it("are all here, by the same names", () => {
    const web = [...webList.matchAll(/id: "([^"]+)",\s*label: "([^"]+)",\s*bg:/g)];
    const names = web.map(([, id, label]) => `${id}: ${label}`);
    expect(names.length).toBeGreaterThan(0);
    expect(WEB_THEMES.map(({ id, label }) => `${id}: ${label}`).sort()).toEqual(names.sort());
  });

  it.each(byId(WEB_THEMES))("%s has the web's colours", (id, { colors, bucketColors }) => {
    for (const [name, hex] of Object.entries(colors)) {
      const property = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      expectSame(hex, webColor(id, property), property);
    }
    expect(bucketColors).toHaveLength(5);
    bucketColors.forEach((hex, index) => expectSame(hex, webColor(id, `p${index + 1}`), hex));
  });
});

describe("a theme in the app", () => {
  it.each(byId(THEMES))("%s can be read everywhere", (_, theme: Theme) => {
    const { colors } = theme;
    const surfaces = [colors.background, colors.card, colors.muted];
    const over = (seeThrough: string, under = surfaces) =>
      under.map((surface) =>
        mix(seeThrough.slice(0, 7), surface, parseInt(seeThrough.slice(7), 16) / 255)
      );
    const pairs: [string, string, string[]][] = [
      ["text", colors.foreground, [...surfaces, colors.raised]],
      ["quiet text", colors.mutedForeground, surfaces],
      ["late", colors.destructive, [...surfaces, ...over(colors.destructiveSoft, [colors.card])]],
      ["today", colors.primary, [colors.background, colors.card]],
      ["a soft button", colors.primarySoftForeground, over(colors.primarySoft)],
      ["a button", colors.primaryForeground, [colors.primary]],
    ];
    expect
      .soft(contrast(colors.muted, colors.card), "rows on a drawer")
      .toBeGreaterThanOrEqual(MIN_SURFACE_CONTRAST);
    for (const [what, text, under] of pairs) {
      for (const surface of under) {
        expect
          .soft(contrast(text, surface), `${what} on ${surface}`)
          .toBeGreaterThanOrEqual(MIN_CONTRAST);
      }
    }
  });

  it.each(byId(THEMES))("%s is dark or light as it says", (_, { scheme, colors }) => {
    const darkText =
      contrast(colors.background, "#000000") > contrast(colors.background, "#ffffff");
    expect(scheme).toBe(darkText ? "light" : "dark");
  });

  it("gives every bucket one of its colours", () => {
    const [theme] = THEMES;
    if (!theme) throw new Error("no themes");
    expect(bucketColor(theme, 0)).toBe(theme.bucketColors[0]);
    expect(bucketColor(theme, 6)).toBe(theme.bucketColors[1]);
    expect(bucketColor(theme, -1)).toBe(theme.bucketColors[0]);
  });
});
