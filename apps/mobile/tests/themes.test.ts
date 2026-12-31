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

const MIN_DATE_DIFFERENCE = 11.5;
const MIN_QUIET_DIFFERENCE = 8.5;
const MIN_BUCKET_DIFFERENCE = 10.5;
// WCAG AA for a mark that isn't text
const MIN_MARK_CONTRAST = 3;

const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

// How far apart two colours look, in OKLab times a hundred
function difference(a: string, b: string): number {
  const [first, second] = [a, b].map((hex) => {
    const [red = 0, green = 0, blue = 0] = channels(hex).map((value) => {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
    const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
    const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  });
  return 100 * Math.hypot(...(first ?? []).map((value, index) => value - (second?.[index] ?? NaN)));
}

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
      ["today", colors.today, surfaces],
      ["soon", colors.soon, surfaces],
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

  it.each(byId(THEMES))("%s has dates that can be told apart", (_, { colors }: Theme) => {
    const { foreground, destructive, today, soon, mutedForeground } = colors;
    const loud = Object.entries({ title: foreground, late: destructive, today, soon });
    loud.forEach(([name, color], index) => {
      expect
        .soft(difference(color, mutedForeground), `${name} and later`)
        .toBeGreaterThanOrEqual(MIN_QUIET_DIFFERENCE);
      for (const [other, otherColor] of loud.slice(index + 1)) {
        expect
          .soft(difference(color, otherColor), `${name} and ${other}`)
          .toBeGreaterThanOrEqual(MIN_DATE_DIFFERENCE);
      }
    });
  });

  it.each(byId(THEMES))("%s has bucket colours that can be told apart", (_, theme: Theme) => {
    theme.bucketColors.forEach((color, index) => {
      expect
        .soft(contrast(color, theme.colors.background), color)
        .toBeGreaterThanOrEqual(MIN_MARK_CONTRAST);
      for (const other of theme.bucketColors.slice(index + 1)) {
        expect
          .soft(difference(color, other), `${color} and ${other}`)
          .toBeGreaterThanOrEqual(MIN_BUCKET_DIFFERENCE);
      }
    });
  });

  it.each(byId(THEMES))("%s has a partner on the other side", (_, { scheme, partner }) => {
    const other = THEMES.find(({ id }) => id === partner);
    expect(other?.scheme).toBe(scheme === "dark" ? "light" : "dark");
    expect(THEMES.find(({ id }) => id === other?.partner)?.partner).toBe(partner);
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
