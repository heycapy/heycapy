import { expect, it } from "vitest";
import { placedAfter } from "@heycapy/core/items/place";
import { arranged, movedTo, placesFor } from "@/buckets/arrange";

it("moves one to a new place", () => {
  expect(movedTo(["a", "b", "c"], "a", 2)).toEqual(["b", "c", "a"]);
  expect(movedTo(["a", "b", "c"], "c", 0)).toEqual(["c", "a", "b"]);
  expect(movedTo(["a", "b", "c"], "b", 1)).toEqual(["a", "b", "c"]);
});

it("keeps up with another device while something is dragged", () => {
  expect(arranged(["a", "b", "c"], undefined)).toEqual(["a", "b", "c"]);
  expect(arranged(["a", "new", "c"], ["c", "gone", "a"])).toEqual(["c", "a", "new"]);
});

it("turns one order into another with as few moves as it can", () => {
  const apply = (from: string[], to: string[]) =>
    placesFor(from, to).reduce((ids, { id, after }) => placedAfter(ids, id, after), from);
  expect(placesFor(["a", "b", "c"], ["a", "b", "c"])).toEqual([]);
  expect(placesFor(["a", "b", "c"], ["c", "a", "b"])).toEqual([{ id: "c", after: null }]);
  expect(apply(["a", "b", "c", "d", "e"], ["e", "c", "a", "d", "b"])).toEqual([
    ...["e", "c", "a", "d", "b"],
  ]);
});

it("keeps items that aren't shown when it turns one order into another", () => {
  const places = placesFor(["done", "a", "b"], ["b", "a"]);
  const now = places.reduce(
    (ids, { id, after }) => placedAfter(ids, id, after),
    ["done", "a", "b"]
  );
  expect(now.filter((id) => id !== "done")).toEqual(["b", "a"]);
  expect(now).toContain("done");
});
