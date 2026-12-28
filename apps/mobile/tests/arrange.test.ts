import { expect, it } from "vitest";
import { arranged, movedTo } from "@/buckets/arrange";

it("moves one to a new place", () => {
  expect(movedTo(["a", "b", "c"], "a", 2)).toEqual(["b", "c", "a"]);
  expect(movedTo(["a", "b", "c"], "c", 0)).toEqual(["c", "a", "b"]);
  expect(movedTo(["a", "b", "c"], "b", 1)).toEqual(["a", "b", "c"]);
});

it("keeps up with another device while something is dragged", () => {
  expect(arranged(["a", "b", "c"], undefined)).toEqual(["a", "b", "c"]);
  expect(arranged(["a", "new", "c"], ["c", "gone", "a"])).toEqual(["c", "a", "new"]);
});
