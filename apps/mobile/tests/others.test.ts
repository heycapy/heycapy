import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { AVATAR_COLOURS } from "@heycapy/core/people/constants";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { membersByBucket, othersFor } from "@/buckets/others";
import { AVATAR_COLORS } from "@/theme/constants";

const [ME, SAM, ANA] = [1, 2, 3];
const [SHARED, MINE] = [10, 11];

const member = (bucketId: number, userId: number, username: string | null) =>
  ({
    entity: "bucket_member",
    id: bucketId * 100 + userId,
    data: { bucketId, userId, username, avatar: null },
  }) as unknown as StoredRecord;

const members = membersByBucket([
  member(SHARED, SAM, "sam"),
  member(SHARED, ME, "me"),
  member(SHARED, ANA, null),
  member(MINE, ME, "me"),
]);
const names = (bucketId: number, assigneeIds: number[]) =>
  othersFor({ bucketId, assigneeIds }, members, ME)?.map(({ name }) => name) ?? null;

it("marks only items that are not for you", () => {
  expect(names(SHARED, [SAM])).toEqual(["sam"]);
  expect(names(SHARED, [ANA, SAM])).toEqual(["sam", "someone"]);
  expect(names(SHARED, [ME])).toBeNull();
  expect(names(SHARED, [ME, SAM])).toBeNull();
  expect(names(SHARED, [ME, SAM, ANA])).toBeNull();
});

it("says when a shared item is for no one, and never marks a bucket of your own", () => {
  expect(names(SHARED, [])).toEqual([]);
  expect(names(MINE, [])).toBeNull();
  expect(names(99, [SAM])).toBeNull();
});

it("draws avatars in the web app's colours", () => {
  const css = readFileSync(new URL("../../../src/app/globals.css", import.meta.url), "utf8");
  expect(AVATAR_COLORS).toHaveLength(AVATAR_COLOURS);
  AVATAR_COLORS.forEach((color, index) => {
    expect(css).toContain(`--color-avatar-${index.toString(36)}: ${color};`);
  });
});
