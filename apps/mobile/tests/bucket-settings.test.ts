import { describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { BucketSettingsPatch, FROM_TWEAKS } from "@heycapy/core/buckets/settings";
import { RECURRENCE_NAMES, SAME_AS_TWEAKS, SORT_NAMES } from "@/bucket-settings/constants";
import { removalCall, removalNote } from "@/bucket-settings/removal";
import { bucketValues, tweaksChoice } from "@/bucket-settings/values";
import { REPEAT_NAMES } from "@/settings/constants";
import { namedChoices } from "@/settings/named-choices";

const bucket = (items = {}, notifications = {}, fieldSchema: object | null = null) =>
  ({
    itemsRules: JSON.stringify(items),
    notificationsRules: JSON.stringify(notifications),
    fieldSchema,
  }) as SyncedBucket;

describe("what a bucket's settings show", () => {
  it("is what the list itself does when nothing was ever set", () => {
    expect(bucketValues(bucket(), {}).settings).toEqual({
      sortBy: "manual",
      showCompleted: true,
      recurrenceMode: "wait",
      defaultReminders: [0],
      notifyAt: "09:00",
      repeat: "once",
      overdue: false,
      notifyOnArrival: false,
      fields: [],
    });
  });

  it("is the bucket's own values, or that they come from tweaks", () => {
    const { settings, own } = bucketValues(
      bucket(
        { sortBy: "deadline", showCompleted: false, recurrenceMode: "moveOn" },
        {
          defaultReminders: [60],
          notifyAt: "18:00",
          repeat: "daily",
          followsTweaks: ["defaultReminders", "overdue"],
        },
        { fields: [], notifyWhenOverdue: true }
      ),
      {}
    );
    expect(settings).toEqual({
      sortBy: "deadline",
      showCompleted: false,
      recurrenceMode: "moveOn",
      defaultReminders: FROM_TWEAKS,
      notifyAt: "18:00",
      repeat: "daily",
      overdue: FROM_TWEAKS,
      notifyOnArrival: false,
      fields: [],
    });
    expect(own).toEqual({
      defaultReminders: [60],
      notifyAt: "18:00",
      repeat: "daily",
      overdue: true,
    });
  });

  it("has what was just changed on top, before the server has it", () => {
    const follows = bucket({ sortBy: "deadline" }, { followsTweaks: ["repeat"] });
    expect(bucketValues(follows, { repeat: "daily", showCompleted: false }).settings).toMatchObject(
      { sortBy: "deadline", repeat: "daily", showCompleted: false }
    );
    const allDay = bucket({}, { followsTweaks: ["notifyAt"] });
    expect(bucketValues(allDay, {}).settings.notifyAt).toBe(FROM_TWEAKS);
    expect(bucketValues(allDay, { notifyAt: "18:00" }).settings.notifyAt).toBe("18:00");
    expect(bucketValues(bucket(), { overdue: FROM_TWEAKS }).settings.overdue).toBe(FROM_TWEAKS);
  });
});

describe("the menus", () => {
  it("offer only what the server takes", () => {
    const keys = { sortBy: SORT_NAMES, recurrenceMode: RECURRENCE_NAMES, repeat: REPEAT_NAMES };
    for (const [key, names] of Object.entries(keys)) {
      for (const value of Object.keys(names)) {
        expect(BucketSettingsPatch.safeParse({ [key]: value }).success).toBe(true);
      }
    }
  });

  it("tick what is set and pass on what is picked", () => {
    const picked: string[] = [];
    const choices = namedChoices(SORT_NAMES, "manual", (value) => picked.push(value));
    expect(choices.filter((c) => c.picked).map((c) => c.label)).toEqual(["my own order"]);
    choices[0]?.onPick();
    expect(picked).toEqual(["deadline"]);
    expect(namedChoices(REPEAT_NAMES, FROM_TWEAKS, () => {}).some((c) => c.picked)).toBe(false);
    expect(tweaksChoice(true, () => {})).toMatchObject({ label: SAME_AS_TWEAKS, picked: true });
  });
});

describe("taking a bucket away", () => {
  it("asks the server for what was picked", () => {
    expect(removalCall("archive", 7)).toEqual({ path: "buckets/7/archive", method: "POST" });
    expect(removalCall("delete", 7)).toEqual({ path: "buckets/7", method: "DELETE" });
    expect(removalCall("leave", 7)).toEqual({ path: "buckets/7/members/me", method: "DELETE" });
  });

  it("warns that it goes for everyone only when there is someone else", () => {
    expect(removalNote("delete", true)).toMatch(/everyone in it.*bring it back/);
    expect(removalNote("archive", false)).toMatch(/^You can bring it back/);
    expect(removalNote("leave", true)).not.toMatch(/everyone/);
  });
});
