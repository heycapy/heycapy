import { AVATAR_SIZE } from "@heycapy/core/people/constants";
import { avatarCode, cellAt, defaultAvatar, type AvatarCells } from "@heycapy/core/people/avatar";
import { cellsBetween, fill, paint, toAvatar } from "@heycapy/core/people/avatar-drawing";
import { AVATAR_EMPTY } from "@heycapy/core/people/constants";
import { UNDO_LIMIT, type PictureTool } from "./constants";

export type Pen = { tool: PictureTool; colour: number; mirror: boolean };
export type Drawing = { cells: AvatarCells; past: AvatarCells[] };

const same = (a: AvatarCells, b: AvatarCells) => a.join("") === b.join("");

// The square under a finger, the nearest one when it has left the board
export function cellUnder(x: number, y: number, boardSize: number): number {
  const place = (at: number) =>
    Math.min(AVATAR_SIZE - 1, Math.max(0, Math.floor((at / boardSize) * AVATAR_SIZE)));
  return cellAt(place(x), place(y));
}

// `from` is where the finger was before, undefined when it just came down
export function drawn(
  cells: AvatarCells,
  { tool, colour, mirror }: Pen,
  from: number | undefined,
  to: number
): AvatarCells {
  if (tool === "fill") {
    return from === undefined ? fill(cells, to, avatarCode(colour), mirror) : cells;
  }
  const code = tool === "eraser" ? AVATAR_EMPTY : avatarCode(colour);
  return paint(cells, from === undefined ? [to] : cellsBetween(from, to), code, mirror);
}

// One step to undo for a whole stroke, none when it changed nothing
export const changedTo = (drawing: Drawing, cells: AvatarCells, before = drawing.cells): Drawing =>
  same(before, cells)
    ? { ...drawing, cells }
    : { cells, past: [...drawing.past, before].slice(-UNDO_LIMIT) };

export function undone(drawing: Drawing): Drawing {
  const cells = drawing.past.at(-1);
  return cells ? { cells, past: drawing.past.slice(0, -1) } : drawing;
}

// What to keep: nothing for an empty board, or for the picture everyone gets by themselves
export function pictureOf(cells: AvatarCells, userId: number): string | null {
  return same(cells, defaultAvatar(userId)) ? null : toAvatar(cells);
}
