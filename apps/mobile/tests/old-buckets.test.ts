import { describe, expect, it } from "vitest";
import type { OldBucket } from "@heycapy/core/buckets/old";
import { removalNote } from "@/bucket-settings/removal";
import { oldBucketText } from "@/buckets/old";

const NOW = new Date(2026, 11, 28, 9, 0);
const text = (kind: OldBucket["kind"], since: Date) =>
  oldBucketText({ id: 1, name: "garden", kind, since }, NOW);

describe("what an old bucket says", () => {
  it("has the day it was archived, with the year when it was another one", () => {
    expect(text("archived", new Date(2026, 10, 3, 23, 0))).toBe("archived 3 nov");
    expect(text("archived", new Date(2025, 11, 31))).toBe("archived 31 dec 2025");
  });

  it("counts the days until a deleted one is gone", () => {
    expect(text("deleted", new Date(2026, 11, 28, 8, 0))).toBe("gone forever in 30 days");
    expect(text("deleted", new Date(2026, 11, 10))).toBe("gone forever in 12 days");
    expect(text("deleted", new Date(2026, 10, 29))).toBe("gone forever tomorrow");
    expect(text("deleted", new Date(2026, 10, 28))).toBe("gone forever today");
    expect(text("deleted", new Date(2026, 9, 1))).toBe("gone forever today");
  });
});

it("says where a bucket can be brought back from before it goes", () => {
  expect(removalNote("archive", false)).toBe("You can bring it back from old buckets.");
  expect(removalNote("delete", false)).toBe("You can bring it back from old buckets for 30 days.");
});
