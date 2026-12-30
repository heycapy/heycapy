import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { listBucketItems, type SyncedItem } from "@heycapy/core/items/list";
import { planReminders } from "@heycapy/core/reminders/plan";
import { movedReminderAt, quickRemindAt } from "@heycapy/core/reminders/later";
import type { NewMutation, StoredRecord } from "@heycapy/core/sync/types";
import { remindText } from "@/buckets/later";
import { dayToKeep, dueOf, momentName, moveChoices } from "@/buckets/move";

const ZONE = "Asia/Kolkata";
const ME = 1;
// Noon in Kolkata
const NOW = new Date("2026-12-27T06:30:00.000Z");
const HOUR = quickRemindAt("60", NOW, ZONE);
const QUIET = { timezone: ZONE, quietHours: { from: "12:30", to: "14:00" } };

const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = ZONE));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const bucket = {
  id: 1,
  name: "home",
  sortOrder: 0,
  createdAt: NOW.toISOString(),
  archivedAt: null,
  deletedAt: null,
  notificationsRules: "{}",
  fieldSchema: null,
};
const row = (entity: string, id: string | number, data: object) =>
  ({ entity, id, rev: 1, key: `${entity}:${id}`, bucketId: 1, data }) as unknown as StoredRecord;

function phone(deadline: string | null, more: object = {}) {
  const records = [
    row("bucket", 1, bucket),
    row("bucket_member", 1, { bucketId: 1, userId: ME, sortOrder: null, channels: null }),
    row("item", "a", {
      id: "a",
      bucketId: 1,
      title: "a",
      status: "active",
      deadline,
      deadlineTimezone: ZONE,
      scheduledAt: null,
      reminderOffsets: null,
      remindNotBefore: null,
      notifiedAt: null,
      overdueNotifiedAt: null,
      completedAt: null,
      deletedAt: null,
      recurring: null,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
      assigneeIds: [ME],
      ...more,
    }),
  ];
  const queue = (changes: NewMutation[]) =>
    changes.map((mutation, seq) => ({ seq, sent: false, mutation }));
  return {
    item(changes: NewMutation[] = []): SyncedItem {
      const queued = { queue: queue(changes), userId: ME, zone: ZONE, now: NOW };
      const [item] = listBucketItems(records, 1, "manual", queued);
      if (!item) throw new Error("the item is gone");
      return item;
    },
    pings: (changes: NewMutation[]) =>
      planReminders({
        records,
        queue: queue(changes),
        userId: ME,
        settings: undefined,
        deviceZone: ZONE,
        now: NOW,
        limit: 10,
      }).map(({ at }) => at.toISOString()),
  };
}
const moved = (item: SyncedItem, settings?: typeof QUIET) =>
  movedReminderAt(item, bucket as unknown as SyncedBucket, settings, ZONE, NOW);

const ask: NewMutation = { type: "item.remind", id: "a", at: HOUR.toISOString() };

it("knows an urgent item, also from a copy stored before items could be", () => {
  const { item } = phone("2026-12-27T12:30:00.000Z");
  expect(item().urgent).toBe(false);
  expect(item([{ type: "item.patch", id: "a", patch: { urgent: true } }]).urgent).toBe(true);
});

describe("a reminder that was moved, on the web or from the reminder itself", () => {
  it("is shown while it is waiting, and leaves the date", () => {
    const due = "2026-12-27T12:30:00.000Z";
    const { item, pings } = phone(due);
    expect(moved(item())).toBeNull();
    expect(moved(item([ask]))).toEqual(HOUR);
    expect(item([ask]).deadline?.toISOString()).toBe(due);
    expect(pings([ask])).toEqual([HOUR.toISOString(), due]);
  });

  it("says when it really goes out, after quiet hours", () => {
    const { item } = phone("2026-12-27T12:30:00.000Z");
    expect(moved(item([ask]), QUIET)?.toISOString()).toBe("2026-12-27T08:30:00.000Z");
  });

  it("is not one the server only holds back after the date was changed", () => {
    const due = "2026-12-28T06:30:00.000Z";
    const held = { remindNotBefore: due, reminderOffsets: [0] };
    expect(moved(phone(due, held).item())).toBeNull();
    const asked = { ...held, notifiedAt: NOW.toISOString() };
    expect(moved(phone(due, asked).item())?.toISOString()).toBe(due);
  });

  it("reads short", () => {
    const tomorrow = quickRemindAt("tomorrow", NOW, ZONE);
    expect([remindText(HOUR, NOW), remindText(tomorrow, NOW)]).toEqual([
      "1:00 pm",
      "tomorrow 12:00 pm",
    ]);
    expect(remindText(new Date("2026-12-30T06:30:00.000Z"), NOW)).toBe("30/12/26 12:00 pm");
  });
});

describe("the moments an item can be moved to", () => {
  // It is noon on sunday 27 december
  const on = (day: string, time = "12:00") => new Date(`${day}T${time}:00+05:30`);
  const choices = (due: string, now = NOW) =>
    moveChoices(due, ZONE, now).map(({ label, detail }) => `${label}: ${detail}`);
  const iso = (day: string, time: string) => on(day, time).toISOString();
  const TUESDAY = on("2026-12-29");

  it("keeps the item's time on another day, also when it is late", () => {
    for (const day of ["2026-12-29", "2026-12-20"]) {
      expect(choices(iso(day, "15:00"), TUESDAY)).toEqual([
        "this evening: 6 pm",
        "tomorrow: 3 pm",
        "next monday: 4 jan, 3 pm",
      ]);
    }
  });

  it("gives whole days to an item with a whole day or no date", () => {
    for (const due of ["", "2026-12-29"]) {
      expect(choices(due, TUESDAY)).toEqual([
        "this evening: 6 pm",
        "tomorrow: all day",
        "next monday: 4 jan, all day",
      ]);
    }
  });

  it("leaves out what the item already has, what is over, and monday said twice", () => {
    expect(choices(iso("2026-12-30", "15:00"), TUESDAY)[1]).toBe("next monday: 4 jan, 3 pm");
    expect(choices(iso("2026-12-29", "18:00"), TUESDAY)[0]).toBe("tomorrow: 6 pm");
    expect(choices("", on("2026-12-29", "18:00"))[0]).toBe("tomorrow: all day");
    expect(choices("")).toEqual(["this evening: 6 pm", "tomorrow: all day"]);
    expect(choices("", on("2026-12-28"))[2]).toBe("next monday: 4 jan, all day");
  });

  it("keeps the day for another time, and takes today when that day is over", () => {
    const at = (due: string) => dayToKeep(due, ZONE, TUESDAY);
    expect(at(iso("2027-01-05", "15:00"))).toBe(iso("2027-01-05", "15:00"));
    expect(at("2027-01-05")).toBe("2027-01-05");
    expect(at(iso("2026-12-20", "15:00"))).toBe(iso("2026-12-29", "15:00"));
    expect(at("2026-12-20")).toBe("2026-12-29");
    expect(at("")).toBe("");
  });

  it("names where it went", () => {
    expect(momentName(iso("2026-12-30", "15:00"), ZONE, TUESDAY)).toBe("tomorrow, 3 pm");
    expect(momentName("2026-12-29", ZONE, TUESDAY)).toBe("today");
  });
});

describe("moving an item", () => {
  const moveTo = (label: string, deadline: string, more?: object) => {
    const { item, pings } = phone(deadline, more);
    const when = moveChoices(dueOf(item()), ZONE, NOW).find((c) => c.label === label)?.when ?? "";
    const move: NewMutation = { type: "item.move", id: "a", deadline: when, clock: ZONE };
    return { item: item([move]), pings: pings([move]) };
  };
  const BEFORE = "2026-12-27T09:30:00.000Z";
  const THREE_PM = "2026-12-28T09:30:00.000Z";

  it("starts reminding again, whatever was asked or sent for the old date", () => {
    const { item, pings } = moveTo("tomorrow", BEFORE, {
      notifiedAt: "2026-12-27T06:00:00.000Z",
      remindNotBefore: "2026-12-30T06:00:00.000Z",
    });
    expect(item.deadline?.toISOString()).toBe(THREE_PM);
    expect(moved(item)).toBeNull();
    expect(pings[0]).toBe(THREE_PM);
  });

  it("goes to a day and time that are over", () => {
    const { item } = phone(THREE_PM);
    const past = "2026-12-20T09:30:00.000Z";
    const back: NewMutation = { type: "item.move", id: "a", deadline: past, clock: ZONE };
    expect(item([back]).deadline?.toISOString()).toBe(past);
  });

  it("moves only this one of a repeat", () => {
    const recurring = JSON.stringify({ enabled: true, frequency: "weekly", interval: 1 });
    const { item } = moveTo("tomorrow", BEFORE, { recurring });
    expect(item.deadline?.toISOString()).toBe(THREE_PM);
    expect(item.scheduledAt?.toISOString()).toBe(BEFORE);
    expect(item.recurring).toBe(recurring);
  });
});
