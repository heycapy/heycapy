import { describe, expect, it } from "vitest";
import { blankCells, defaultAvatar } from "@heycapy/core/people/avatar";
import { COLOUR_NAMES, UNDO_LIMIT } from "@/settings/picture/constants";
import {
  cellUnder,
  changedTo,
  drawn,
  pictureOf,
  undone,
  type Drawing,
} from "@/settings/picture/drawing";
import { AVATAR_COLORS } from "@/theme/constants";

const pencil = { tool: "pencil", colour: 8, mirror: false } as const;
const painted = (cells: readonly string[]) =>
  cells.flatMap((cell, index) => (cell === "." ? [] : [index]));

describe("drawing a picture", () => {
  it("finds the square under a finger, also when it left the board", () => {
    expect(cellUnder(0, 0, 288)).toBe(0);
    expect(cellUnder(17.9, 18, 288)).toBe(16);
    expect(cellUnder(-50, 999, 288)).toBe(240);
    expect(cellUnder(288, 288, 288)).toBe(255);
  });

  it("leaves no gaps when a finger moves fast, and mirrors", () => {
    expect(painted(drawn(blankCells(), pencil, undefined, 3))).toEqual([3]);
    expect(painted(drawn(blankCells(), pencil, 0, 4))).toEqual([0, 1, 2, 3, 4]);
    expect(painted(drawn(blankCells(), { ...pencil, mirror: true }, undefined, 0))).toEqual([
      0, 15,
    ]);
  });

  it("fills once for each touch, and erases", () => {
    const full = drawn(blankCells(), { ...pencil, tool: "fill" }, undefined, 7);
    expect(painted(full)).toHaveLength(256);
    expect(drawn(full, { ...pencil, colour: 1, tool: "fill" }, 7, 8)).toBe(full);
    expect(painted(drawn(full, { ...pencil, tool: "eraser" }, 0, 1))).toHaveLength(254);
  });

  it("undoes a whole stroke, and only what changed something", () => {
    const start: Drawing = { cells: blankCells(), past: [] };
    const cells = drawn(start.cells, pencil, 0, 9);
    const one = changedTo({ ...start, cells }, cells, start.cells);
    expect(changedTo(one, cells)).toEqual(one);
    expect(undone(one)).toEqual(start);
    expect(undone(start)).toBe(start);
  });

  it("remembers only so many strokes", () => {
    let drawing: Drawing = { cells: blankCells(), past: [] };
    for (let i = 0; i < UNDO_LIMIT + 5; i++) {
      drawing = changedTo(drawing, drawn(drawing.cells, pencil, undefined, i));
    }
    expect(drawing.past).toHaveLength(UNDO_LIMIT);
  });

  it("keeps nothing for an empty board or the picture everyone gets", () => {
    expect(pictureOf(blankCells(), 7)).toBeNull();
    expect(pictureOf(defaultAvatar(7), 7)).toBeNull();
    expect(pictureOf(defaultAvatar(8), 7)).toHaveLength(256);
  });
});

it("has a name for every colour", () => {
  expect(COLOUR_NAMES).toHaveLength(AVATAR_COLORS.length);
});
