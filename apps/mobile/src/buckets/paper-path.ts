import type { Pattern } from "./constants";

type Sheet = { width: number; height: number; cell: number; left: number; top: number };

// Lines from one side to the other, for dots only the ones the dots are on
export function paperPath(pattern: Pattern, { width, height, cell, left, top }: Sheet): string {
  const start = left % cell;
  const across: string[] = [];
  for (let y = top; y < height; y += cell) {
    across.push(`M${pattern === "dots" ? start : 0} ${y}H${width}`);
  }
  if (pattern === "dots") return across.join("");
  const down: string[] = [];
  for (let x = start; x < width; x += cell) down.push(`M${x} 0V${height}`);
  return [...across, ...down].join("");
}
