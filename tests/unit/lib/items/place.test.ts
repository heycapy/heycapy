import { expect, it } from "vitest";
import { placedAfter } from "@heycapy/core/items/place";

const IDS = ["a", "b", "c", "d"];

it.each([
  ["down", "a", "c", ["b", "c", "a", "d"]],
  ["up", "d", "a", ["a", "d", "b", "c"]],
  ["to the top", "c", null, ["c", "a", "b", "d"]],
  ["to the end", "a", "d", ["b", "c", "d", "a"]],
  ["to where it already is", "b", "a", IDS],
])("moves one %s", (_, id, after, placed) => {
  expect(placedAfter(IDS, id, after)).toEqual(placed);
});

it("leaves the list as it was when there is nothing to go by", () => {
  expect(placedAfter(IDS, "gone", "a")).toBe(IDS);
  expect(placedAfter(IDS, "a", "gone")).toBe(IDS);
  expect(placedAfter(IDS, "a", "a")).toBe(IDS);
});
