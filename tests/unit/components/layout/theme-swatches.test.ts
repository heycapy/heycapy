import { describe, expect, it } from "vitest";
import {
  THEME_GRID_CLASS,
  THEME_GRID_COLUMNS,
  THEMES,
} from "@/components/layout/settings-constants";

const HEX = /^#[0-9a-f]{6}$/i;

describe("theme swatches", () => {
  it.each(THEMES.map((theme) => theme.id))("%s has a valid bg, fg and accent hex", (id) => {
    const theme = THEMES.find((t) => t.id === id);
    expect(theme?.bg).toMatch(HEX);
    expect(theme?.fg).toMatch(HEX);
    expect(theme?.accent).toMatch(HEX);
  });

  it("keeps the grid class in step with the column count", () => {
    expect(THEME_GRID_CLASS).toBe(`grid-cols-${THEME_GRID_COLUMNS}`);
  });
});
