import { expect, it } from "vitest";
import { pileColors } from "@/buckets/pile";
import { THEMES } from "@/theme/themes";

const [theme] = THEMES;
const TODAY = theme.colors.primary;
const [RED, BLUE, GREEN] = theme.bucketColors;
const buckets = [0, 1, 2].map((colorIndex) => ({ id: colorIndex + 10, colorIndex }));

it("puts the open bucket in front and the next two behind it", () => {
  expect(pileColors(theme, buckets, 10)).toEqual([RED, BLUE, GREEN]);
});

it("starts over with today after the last bucket", () => {
  expect(pileColors(theme, buckets, 11)).toEqual([BLUE, GREEN, TODAY]);
  expect(pileColors(theme, buckets, 12)).toEqual([GREEN, TODAY, RED]);
});

it("has today in front when no bucket is open", () => {
  expect(pileColors(theme, buckets)).toEqual([TODAY, RED, BLUE]);
});

it("is smaller when there are fewer lists", () => {
  expect(pileColors(theme, buckets.slice(0, 1), 10)).toEqual([RED, TODAY]);
  expect(pileColors(theme, [])).toEqual([TODAY]);
});
