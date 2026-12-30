import { TRASH_RETENTION_DAYS, type OldBucket } from "@heycapy/core/buckets/old";
import { daysFromToday } from "@heycapy/core/items/relative-day";
import { MONTH_NAMES } from "@heycapy/core/time/constants";

// "archived 3 nov", "gone forever in 12 days"
export function oldBucketText({ kind, since }: OldBucket, now: Date): string {
  if (kind === "archived") {
    const month = (MONTH_NAMES[since.getMonth()] ?? "").slice(0, 3);
    const year = since.getFullYear() === now.getFullYear() ? "" : ` ${since.getFullYear()}`;
    return `archived ${since.getDate()} ${month}${year}`;
  }
  const left = TRASH_RETENTION_DAYS + daysFromToday(since, now);
  if (left <= 0) return "gone forever today";
  return left === 1 ? "gone forever tomorrow" : `gone forever in ${left} days`;
}
