import {
  AVATAR_PATTERN,
  avatarCode,
  blankCells,
  cellAt,
  type AvatarCells,
} from "@heycapy/core/people/avatar";
import { AVATAR_EMPTY, AVATAR_SIZE } from "@heycapy/core/people/constants";

const CELLS = AVATAR_SIZE * AVATAR_SIZE;

export function toCells(avatar: string | null): AvatarCells {
  return avatar !== null && AVATAR_PATTERN.test(avatar) ? [...avatar] : blankCells();
}

export function presetCells(rows: readonly string[], background: number): AvatarCells {
  return toCells(rows.join("").replaceAll(AVATAR_EMPTY, avatarCode(background)));
}

// A drawing with nothing on it is saved as no avatar
export function toAvatar(cells: AvatarCells): string | null {
  return cells.every((cell) => cell === AVATAR_EMPTY) ? null : cells.join("");
}

function mirrorOf(index: number): number {
  const x = index % AVATAR_SIZE;
  return index - x + (AVATAR_SIZE - 1 - x);
}

export function paint(
  cells: AvatarCells,
  indexes: readonly number[],
  code: string,
  mirror: boolean
): AvatarCells {
  const next = [...cells];
  for (const index of indexes) {
    next[index] = code;
    if (mirror) next[mirrorOf(index)] = code;
  }
  return next;
}

function neighbours(index: number): number[] {
  const x = index % AVATAR_SIZE;
  const result: number[] = [];
  if (x > 0) result.push(index - 1);
  if (x < AVATAR_SIZE - 1) result.push(index + 1);
  if (index >= AVATAR_SIZE) result.push(index - AVATAR_SIZE);
  if (index < CELLS - AVATAR_SIZE) result.push(index + AVATAR_SIZE);
  return result;
}

function region(cells: AvatarCells, start: number): number[] {
  const target = cells[start];
  const seen = new Set([start]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const next of neighbours(queue[i])) {
      if (!seen.has(next) && cells[next] === target) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return queue;
}

export function fill(
  cells: AvatarCells,
  start: number,
  code: string,
  mirror: boolean
): AvatarCells {
  const indexes = region(cells, start);
  if (mirror) indexes.push(...region(cells, mirrorOf(start)));
  return paint(cells, indexes, code, false);
}

// Every cell on the straight line between two cells, so a fast drag leaves no gaps
export function cellsBetween(from: number, to: number): number[] {
  let x = from % AVATAR_SIZE;
  let y = Math.floor(from / AVATAR_SIZE);
  const endX = to % AVATAR_SIZE;
  const endY = Math.floor(to / AVATAR_SIZE);
  const dx = Math.abs(endX - x);
  const dy = -Math.abs(endY - y);
  const stepX = x < endX ? 1 : -1;
  const stepY = y < endY ? 1 : -1;
  let error = dx + dy;
  const result = [cellAt(x, y)];
  while (x !== endX || y !== endY) {
    const doubled = 2 * error;
    if (doubled >= dy) {
      error += dy;
      x += stepX;
    }
    if (doubled <= dx) {
      error += dx;
      y += stepY;
    }
    result.push(cellAt(x, y));
  }
  return result;
}
