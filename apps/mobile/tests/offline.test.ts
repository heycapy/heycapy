import { describe, expect, it } from "vitest";
import { offlineLabel, offlineNote, SYNC_NOTICES } from "@/sync/constants";

describe("being offline", () => {
  it("says what is waiting", () => {
    expect(offlineLabel(0)).toBe("offline");
    expect(offlineLabel(1)).toBe("offline, 1 change waiting");
    expect(offlineNote(1)).toContain("1 change is saved on this phone");
    expect(offlineNote(3)).toContain("3 changes are saved on this phone");
    expect(offlineNote(0)).toContain("everything still works");
  });

  it("has no line of text of its own, unlike what needs the person", () => {
    expect(Object.keys(SYNC_NOTICES).sort()).toEqual(["failed", "upgrade"]);
  });
});
