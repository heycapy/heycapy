import { BUCKET_PALETTE } from "./constants";

export function bucketColor(colorIndex: number): string {
  return BUCKET_PALETTE[Math.max(colorIndex, 0) % BUCKET_PALETTE.length];
}

export const TODAY_COLOR = "var(--foreground)";

// The open bucket's colour, then those of the buckets after it, with today before the first
export function pileColors(
  buckets: readonly { id: number; colorIndex: number }[],
  openId: number | null
): string[] {
  const all = [TODAY_COLOR, ...buckets.map((b) => bucketColor(b.colorIndex))];
  const at = buckets.findIndex((b) => b.id === openId) + 1;
  return [...all.slice(at), ...all.slice(0, at)];
}
