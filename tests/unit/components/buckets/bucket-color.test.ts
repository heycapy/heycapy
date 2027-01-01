import { expect, it } from "vitest";
import { bucketColor, pileColors, TODAY_COLOR } from "@/components/buckets/bucket-color";

const buckets = [
  { id: 7, colorIndex: 2 },
  { id: 3, colorIndex: 0 },
];

it("the pile starts with the open bucket and goes round through today", () => {
  expect(pileColors(buckets, null)).toEqual([TODAY_COLOR, bucketColor(2), bucketColor(0)]);
  expect(pileColors(buckets, 7)).toEqual([bucketColor(2), bucketColor(0), TODAY_COLOR]);
  expect(pileColors(buckets, 3)).toEqual([bucketColor(0), TODAY_COLOR, bucketColor(2)]);
  expect(pileColors([], null)).toEqual([TODAY_COLOR]);
});
