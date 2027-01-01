import { describe, expect, it } from "vitest";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { ownProfile } from "@/settings/own-profile";

const member = (userId: number, username: string | null, avatar: string | null = null) =>
  ({ entity: "bucket_member", data: { bucketId: 1, userId, username, avatar } }) as StoredRecord;

describe("your own name and picture at the top of tweaks", () => {
  it("are yours, not those of someone you share with", () => {
    const records = [member(2, "sam", "sams"), member(1, "mira", "miras")];
    expect(ownProfile(records, 1)).toEqual({ name: "mira", avatar: "miras" });
  });

  it("are left out without a name, or before anything is downloaded", () => {
    expect(ownProfile([member(1, null)], 1)).toEqual({ name: null, avatar: null });
    expect(ownProfile([member(2, "sam")], 1)).toEqual({ name: null, avatar: null });
    expect(ownProfile([], 1)).toEqual({ name: null, avatar: null });
  });
});
