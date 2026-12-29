import { expect, it } from "vitest";
import { landing, shifted } from "@/components/drag";

const HEIGHTS = [50, 100, 50, 80];

it("stays until it is past half of the next row", () => {
  expect(landing(HEIGHTS, 0, 50)).toEqual({ to: 0, shift: 0 });
  expect(landing(HEIGHTS, 0, 51)).toEqual({ to: 1, shift: 100 });
});

it("adds up rows of different heights, both ways", () => {
  expect(landing(HEIGHTS, 0, 130)).toEqual({ to: 2, shift: 150 });
  expect(landing(HEIGHTS, 3, -101)).toEqual({ to: 1, shift: -150 });
});

it("ends at the first and the last row", () => {
  expect(landing(HEIGHTS, 1, 9999)).toEqual({ to: 3, shift: 130 });
  expect(landing(HEIGHTS, 1, -9999)).toMatchObject({ to: 0, shift: -50 });
});

it("doesn't pass a row that was never drawn", () => {
  expect(landing([50, 50, undefined, 50], 0, 9999)).toEqual({ to: 1, shift: 50 });
});

it("counts only the rows between where one was and where it lands as moved", () => {
  const ids = ["a", "b", "c", "d", "e"];
  expect(shifted(ids, 1, 3)).toEqual(["b", "c", "d"]);
  expect(shifted(ids, 3, 1)).toEqual(["b", "c", "d"]);
  expect(shifted(ids, 2, 2)).toEqual([]);
});
