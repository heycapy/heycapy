import { BUCKET_COLORS } from "@/theme/constants";

export function bucketColor(colorIndex: number): string {
  return BUCKET_COLORS[Math.max(colorIndex, 0) % BUCKET_COLORS.length] ?? BUCKET_COLORS[0];
}
