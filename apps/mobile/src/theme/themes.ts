import { MIN_SURFACE_CONTRAST, mix, readable } from "./contrast";
import { WEB_THEMES } from "./web-themes";

const SOFT = 0.2;
const DESTRUCTIVE_SOFT = 26 / 255;
const RAISED = 0.2;
// Faint, as words are written over them
const GRID_LINE = 0.11;
const DOT = 0.22;
const STRONGEST = { dark: "#ffffff", light: "#000000" } as const;

const seeThrough = (color: string, amount: number) =>
  `${color}${Math.round(amount * 255)
    .toString(16)
    .padStart(2, "0")}`;

// The app puts text on more surfaces than the web does, so some of it needs a stronger shade
function appColors({ scheme, colors: web }: (typeof WEB_THEMES)[number]) {
  const { background, foreground, card, primary } = web;
  const muted = readable(web.muted, foreground, [card], MIN_SURFACE_CONTRAST);
  const strongest = STRONGEST[scheme];
  const surfaces = [background, card, muted];
  return {
    ...web,
    muted,
    mutedForeground: readable(web.mutedForeground, strongest, surfaces),
    raised: readable(mix(foreground, muted, RAISED), muted, [foreground]),
    today: readable(web.today, strongest, surfaces),
    soon: readable(web.soon, strongest, surfaces),
    gridLine: mix(foreground, background, GRID_LINE),
    dot: mix(foreground, background, DOT),
    // See-through, so they suit whatever they lie on
    primarySoft: seeThrough(primary, SOFT),
    primarySoftForeground: readable(
      primary,
      strongest,
      surfaces.map((surface) => mix(primary, surface, SOFT))
    ),
    destructive: readable(web.destructive, strongest, [
      ...surfaces,
      mix(web.destructive, card, DESTRUCTIVE_SOFT),
    ]),
    destructiveSoft: seeThrough(web.destructive, DESTRUCTIVE_SOFT),
  };
}

export const THEMES = WEB_THEMES.map((theme) => ({ ...theme, colors: appColors(theme) }));

export type Theme = (typeof THEMES)[number];
export type ThemeId = Theme["id"];
export type Colors = Theme["colors"];
export type ColorName = keyof Colors;
