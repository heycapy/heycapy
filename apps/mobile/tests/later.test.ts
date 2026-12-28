import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { listBucketItems, type SyncedItem } from "@heycapy/core/items/list";
import { planReminders } from "@heycapy/core/reminders/plan";
import { movedReminderAt, quickRemindAt } from "@heycapy/core/reminders/later";
import type { NewMutation, StoredRecord } from "@heycapy/core/sync/types";
import {
  canRemind,
  choiceLabel,
  moveToTomorrow,
  remindLater,
  remindText,
  undoRemindLater,
} from "@/buckets/later";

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

describe("reminding later", () => {
  it("moves the reminder and leaves the date", () => {
    const due = "2026-12-27T12:30:00.000Z";
    const { item, pings } = phone(due);
    const changes = remindLater(item(), HOUR, ZONE);
    expect(moved(item())).toBeNull();
    expect(item(changes).deadline?.toISOString()).toBe(due);
    expect(moved(item(changes))).toEqual(HOUR);
    expect(pings(changes)).toEqual([HOUR.toISOString(), due]);
    expect(pings([...changes, undoRemindLater(item(), NOW)])).toEqual([due]);
  });

  it("gives an item without a date that time as its date, with one reminder", () => {
    const { item, pings } = phone(null);
    const changes = remindLater(item(), HOUR, ZONE);
    expect(item(changes).deadline).toEqual(HOUR);
    expect(pings(changes)).toEqual([HOUR.toISOString()]);
    const undone = item([...changes, undoRemindLater(item(), NOW)]);
    expect([undone.deadline, moved(undone)]).toEqual([null, null]);
  });

  it("says when it really goes out, after quiet hours", () => {
    const { item } = phone("2026-12-27T12:30:00.000Z");
    const later = item(remindLater(item(), HOUR, ZONE));
    expect(moved(later, QUIET)?.toISOString()).toBe("2026-12-27T08:30:00.000Z");
  });

  it("is not for a done item or one nobody is reminded about", () => {
    const { item } = phone(null);
    expect(canRemind(item())).toBe(true);
    expect(canRemind({ ...item(), status: "completed" })).toBe(false);
    expect(canRemind({ ...item(), assigneeIds: [] })).toBe(false);
  });
});

describe("moving to tomorrow", () => {
  const tomorrow = (deadline: string | null, more?: object) => {
    const { item, pings } = phone(deadline, more);
    const move = moveToTomorrow(item(), ZONE, NOW);
    return { move, item: item([move]), pings: pings([move]) };
  };
  const THREE_PM = "2026-12-28T09:30:00.000Z";
  const WHOLE_DAY = "2026-12-27T18:30:00.000Z";

  it("keeps the time, also of an item that is late or due later", () => {
    for (const day of ["2026-12-27", "2026-12-24", "2027-02-10"]) {
      const { item, pings } = tomorrow(`${day}T09:30:00.000Z`);
      expect(item.deadline?.toISOString()).toBe(THREE_PM);
      expect(pings[0]).toBe(THREE_PM);
      expect(moved(item)).toBeNull();
    }
  });

  it("keeps a whole day whole, and gives an item without a date the whole day", () => {
    for (const before of ["2026-12-26T18:30:00.000Z", null]) {
      const { move, item } = tomorrow(before);
      expect(move).toMatchObject({ deadline: "2026-12-28" });
      expect(item.deadline?.toISOString()).toBe(WHOLE_DAY);
    }
  });

  it("starts reminding again, whatever was asked or sent for the old date", () => {
    const { item, pings } = tomorrow("2026-12-27T09:30:00.000Z", {
      notifiedAt: "2026-12-27T06:00:00.000Z",
      remindNotBefore: "2026-12-30T06:00:00.000Z",
    });
    expect(moved(item)).toBeNull();
    expect(pings[0]).toBe(THREE_PM);
  });

  it("moves only this one of a repeat", () => {
    const before = "2026-12-27T09:30:00.000Z";
    const recurring = JSON.stringify({ enabled: true, frequency: "weekly", interval: 1 });
    const { item } = tomorrow(before, { recurring });
    expect(item.deadline?.toISOString()).toBe(THREE_PM);
    expect(item.scheduledAt?.toISOString()).toBe(before);
    expect(item.recurring).toBe(recurring);
  });
});

it("reads short", () => {
  const tomorrow = quickRemindAt("tomorrow", NOW, ZONE);
  expect([choiceLabel("60"), choiceLabel("tomorrow")]).toEqual(["1 hour", "tomorrow"]);
  expect([remindText(HOUR, NOW), remindText(tomorrow, NOW)]).toEqual([
    "1:00 pm",
    "tomorrow 12:00 pm",
  ]);
  expect(remindText(new Date("2026-12-30T06:30:00.000Z"), NOW)).toBe("30/12/26 12:00 pm");
});
