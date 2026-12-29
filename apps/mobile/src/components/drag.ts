// Where a row dragged this far lands, and how far that is. Rows that were never drawn have no
// height yet, so it can't go past them
export function landing(
  heights: readonly (number | undefined)[],
  from: number,
  moved: number
): { to: number; shift: number } {
  "worklet";
  const step = moved < 0 ? -1 : 1;
  const distance = Math.abs(moved);
  let to = from;
  let passed = 0;
  for (let i = from + step; i >= 0 && i < heights.length; i += step) {
    const height = heights[i];
    if (height === undefined || distance <= passed + height / 2) break;
    passed += height;
    to = i;
  }
  return { to, shift: passed * step };
}

// The rows that have another place after a drop
export const shifted = <Id>(ids: readonly Id[], from: number, to: number): Id[] =>
  from === to ? [] : ids.slice(Math.min(from, to), Math.max(from, to) + 1);
