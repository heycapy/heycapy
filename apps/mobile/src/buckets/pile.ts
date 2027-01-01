import type { Theme } from "@/theme/themes";
import { bucketColor } from "./color";

const PILE_SIZE = 3;

type Coloured = { id: number; colorIndex: number };

// The open list's colour, then those of the lists after it. Without an open bucket it's today
export function pileColors(
  theme: Theme,
  buckets: readonly Coloured[],
  openId?: number
): [string, ...string[]] {
  const all = [
    theme.colors.primary,
    ...buckets.map(({ colorIndex }) => bucketColor(theme, colorIndex)),
  ];
  const at = buckets.findIndex(({ id }) => id === openId) + 1;
  const [first = theme.colors.primary, ...rest] = [...all.slice(at), ...all.slice(0, at)];
  return [first, ...rest.slice(0, PILE_SIZE - 1)];
}
