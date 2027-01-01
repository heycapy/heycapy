import { describe, expect, it } from "vitest";
import { countBuckets, countOpen } from "@/components/buckets/bucket-counts";

// Local times, like the browser sees them
const NOW = new Date(2026, 10, 5, 15, 0);
const at = (days: number, hour = 12) => new Date(2026, 10, 5 + days, hour, 0);
const open = (bucketId: number, deadline: Date | null) => ({
  bucketId,
  deadline,
  deadlineTimezone: null,
});

describe("countBuckets", () => {
  it("counts each bucket's open and late items, and today's from all of them", () => {
    const { today, buckets } = countBuckets(
      [open(1, at(-2)), open(1, at(3)), open(2, at(0, 9)), open(3, at(0, 20)), open(4, null)],
      NOW
    );
    expect(Object.fromEntries(buckets)).toEqual({
      1: { open: 2, late: 1 },
      2: { open: 1, late: 1 },
      3: { open: 1, late: 0 },
      4: { open: 1, late: 0 },
    });
    expect(today).toEqual({ open: 3, late: 2 });
  });

  it("is zero for today with no open items", () => {
    expect(countBuckets([], NOW).today).toEqual({ open: 0, late: 0 });
  });
});

describe("countOpen", () => {
  it("an all-day item is due all of today, not late", () => {
    expect(countOpen([open(1, at(0, 0))], NOW)).toEqual({ open: 1, late: 0 });
  });
});
