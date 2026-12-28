import type { Theme } from "@/theme/themes";

export function bucketColor({ bucketColors }: Theme, colorIndex: number): string {
  return bucketColors[Math.max(colorIndex, 0) % bucketColors.length] ?? bucketColors[0];
}
