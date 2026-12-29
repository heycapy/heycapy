import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { planAlarms, planReminders, rungItems } from "@heycapy/core/reminders/plan";
import type { NewMutation, StoredRecord } from "@heycapy/core/sync/types";
import type { WireItem, WireReminderSettings } from "@heycapy/core/sync/wire";

const ME = 9;
const FRIEND = 10;
const NOW = new Date("2026-03-10T06:30:00.000Z"); // 12:00 in Kolkata
const ZONE = "Asia/Kolkata";
const local = (text: string) => new Date(`${text}:00+05:30`).toISOString();

const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = ZONE));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

type BucketOptions = { rules?: object; overdue?: object; archivedAt?: string };

const bucket = (id: number, { rules = {}, overdue = {}, archivedAt }: BucketOptions = {}) =>
  ({
    entity: "bucket",
    id,
    rev: 1,
    key: `bucket:${id}`,
    bucketId: id,
    data: {
      id,
      name: `bucket ${id}`,
      sortOrder: id,
      createdAt: NOW.toISOString(),
      archivedAt: archivedAt ?? null,
      deletedAt: null,
      notificationsRules: JSON.stringify(rules),
      fieldSchema: JSON.stringify(overdue),
    },
  }) as unknown as StoredRecord;

const member = (bucketId: number, userId: number) =>
  ({
    entity: "bucket_member",
    id: bucketId * 100 + userId,
    rev: 1,
    key: `bucket_member:${bucketId}:${userId}`,
    bucketId,
    data: { bucketId, userId, sortOrder: null, channels: null },
  }) as unknown as StoredRecord;

const item = (id: string, deadline: string | null, more: Partial<WireItem> = {}) =>
  ({
    entity: "item",
    id,
    rev: 1,
    key: `item:${id}`,
    bucketId: more.bucketId ?? 1,
    data: {
      id,
      bucketId: 1,
      title: id,
      status: "active",
      deadline,
      deadlineTimezone: ZONE,
      assigneeIds: [ME],
      reminderOffsets: null,
      remindNotBefore: null,
      scheduledAt: null,
      notifiedAt: null,
      overdueNotifiedAt: null,
      completedAt: null,
      deletedAt: null,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
      ...more,
    },
  }) as unknown as StoredRecord;

const reminded = (id: string, at: { notifiedAt?: string; overdueNotifiedAt?: string }) =>
  ({
    entity: "item_reminder",
    id,
    rev: 1,
    key: `item_reminder:${id}`,
    bucketId: null,
    data: { itemId: id, notifiedAt: null, overdueNotifiedAt: null, ...at },
  }) as unknown as StoredRecord;

type Options = {
  now?: Date;
  limit?: number;
  settings?: WireReminderSettings;
  changes?: NewMutation[];
};

const plan = (records: StoredRecord[], options?: Options) =>
  planReminders(inputOf(records, options));
const alarms = (records: StoredRecord[], options?: Options) =>
  planAlarms(inputOf(records, options));

function inputOf(
  records: StoredRecord[],
  { now = NOW, limit = 64, settings, changes = [] }: Options = {}
) {
  return {
    records: [bucket(1), member(1, ME), ...records].filter(
      (r, i, all) => all.findLastIndex((other) => other.key === r.key) === i
    ),
    queue: changes.map((mutation, i) => ({ seq: i + 1, sent: false, mutation })),
    userId: ME,
    settings,
    deviceZone: ZONE,
    now,
    limit,
  };
}
const times = (reminders: ReturnType<typeof plan>) => reminders.map((r) => r.at.toISOString());

describe("planReminders", () => {
  it("plans every offset still ahead, earliest first across items", () => {
    const records = [
      item("later", local("2026-03-11T15:00"), { reminderOffsets: [1440, 60, 0] }),
      item("sooner", local("2026-03-10T18:00")),
      item("past", local("2026-03-09T18:00")),
    ];
    expect(plan(records).map((r) => [r.title, r.at.toISOString()])).toEqual([
      ["later", local("2026-03-10T15:00")],
      ["sooner", local("2026-03-10T18:00")],
      ["later", local("2026-03-11T14:00")],
      ["later", local("2026-03-11T15:00")],
    ]);
  });

  it("says what is due, as it reads when it goes out", () => {
    const records = [
      bucket(1, { overdue: { notifyWhenOverdue: true } }),
      item("rent", local("2026-03-11T15:00"), { reminderOffsets: [1440, 0] }),
    ];
    expect(plan(records).map((r) => r.body)).toEqual([
      "bucket 1 · due tomorrow, Wed 11/03/26 3:00 pm",
      "bucket 1 · due today, 3:00 pm",
      "bucket 1 · overdue, was due 3:00 pm",
    ]);
  });

  it("reminds about an all-day item at nine", () => {
    const reminders = plan([item("day", local("2026-03-12T00:00"))]);
    expect(times(reminders)).toEqual([local("2026-03-12T09:00")]);
    expect(reminders[0]?.body).toBe("bucket 1 · due today");
  });

  it("leaves out what isn't open, isn't theirs or is in an archived bucket", () => {
    const due = local("2026-03-11T15:00");
    const records = [
      member(1, FRIEND),
      bucket(2, { archivedAt: NOW.toISOString() }),
      member(2, ME),
      item("done", due, { status: "completed" }),
      item("missed", due, { status: "missed" }),
      item("deleted", due, { deletedAt: NOW.toISOString() }),
      item("friend's", due, { assigneeIds: [FRIEND] }),
      item("archived", due, { bucketId: 2 }),
      item("undated", null),
    ];
    expect(plan(records)).toEqual([]);
  });

  it("holds reminders until quiet hours end, the person's and the bucket's", () => {
    const night = item("night", local("2026-03-11T23:30"));
    const settings = { timezone: ZONE, quietHours: { from: "22:00", to: "07:00" } };
    expect(times(plan([night], { settings }))).toEqual([local("2026-03-12T07:00")]);

    const quiet = bucket(1, { rules: { quietHours: { from: "06:00", to: "08:30" } } });
    expect(times(plan([quiet, night], { settings }))).toEqual([local("2026-03-12T08:30")]);
  });

  it("uses the person's saved clock, or the phone's while none is saved", () => {
    const day = [item("day", local("2026-03-12T00:00"))];
    const at = (timezone: string) => times(plan(day, { settings: { timezone, quietHours: null } }));
    expect(at("Europe/Berlin")).toEqual(["2026-03-12T08:00:00.000Z"]);
    expect(at("UTC")).toEqual([local("2026-03-12T09:00")]);
  });

  it("repeats daily from the last reminder, up to the limit", () => {
    const records = [
      bucket(1, { rules: { repeat: "daily" } }),
      item("pills", local("2026-02-01T08:00")),
    ];
    expect(times(plan(records, { limit: 3 }))).toEqual([
      local("2026-03-11T08:00"),
      local("2026-03-12T08:00"),
      local("2026-03-13T08:00"),
    ]);
    expect(plan(records)).toHaveLength(64);
  });

  it("carries on from what the server already sent", () => {
    const records = [
      bucket(1, {
        rules: { repeat: "daily" },
        overdue: { notifyWhenOverdue: true, overdueRepeatHours: 6 },
      }),
      item("x", local("2026-03-10T09:00")),
      reminded("x", {
        notifiedAt: local("2026-03-10T09:01"),
        overdueNotifiedAt: local("2026-03-10T10:00"),
      }),
    ];
    expect(times(plan(records, { limit: 4 }))).toEqual([
      local("2026-03-10T16:00"),
      local("2026-03-10T22:00"),
      local("2026-03-11T04:00"),
      local("2026-03-11T09:01"),
    ]);
  });

  it("sends one alert for all those held back by the same quiet hours", () => {
    const records = [
      bucket(1, { overdue: { notifyWhenOverdue: true, overdueRepeatHours: 1 } }),
      item("x", local("2026-03-10T09:00")),
    ];
    const settings = { timezone: ZONE, quietHours: { from: "14:00", to: "08:00" } };
    expect(times(plan(records, { settings, limit: 3 }))).toEqual([
      local("2026-03-10T13:00"),
      local("2026-03-11T08:00"),
      local("2026-03-11T09:00"),
    ]);
  });

  it("gives the same ids and times whenever it is made", () => {
    const records = [
      bucket(1, {
        rules: { repeat: "daily" },
        overdue: { notifyWhenOverdue: true, overdueRepeatHours: 5 },
      }),
      item("x", local("2026-01-10T09:00"), { reminderOffsets: [90, 0] }),
    ];
    const settings = { timezone: ZONE, quietHours: { from: "22:00", to: "07:00" } };
    const first = plan(records, { settings });
    for (const hours of [1, 7, 26, 50, 75]) {
      const now = new Date(NOW.getTime() + hours * 3_600_000);
      const ahead = first.filter((r) => r.at > now);
      const again = plan(records, { settings, now }).slice(0, ahead.length);
      expect(again).toEqual(ahead);
    }
  });

  it("waits for a time the person asked to be reminded again at", () => {
    const records = [
      bucket(1, { overdue: { notifyWhenOverdue: true, overdueRepeatHours: 24 } }),
      item("x", local("2026-03-01T09:00"), { remindNotBefore: local("2026-03-15T10:00") }),
    ];
    const [first] = plan(records);
    expect(first?.at.toISOString()).toBe(local("2026-03-15T10:00"));
  });

  it("plans a time asked for on this phone before the item's own, and keeps it as time passes", () => {
    const due = local("2026-03-10T18:00");
    const ask: NewMutation = { type: "item.remind", id: "x", at: local("2026-03-10T13:00") };
    const both = [local("2026-03-10T13:00"), due];
    expect(times(plan([item("x", due)], { changes: [ask] }))).toEqual(both);
    const already = reminded("x", { notifiedAt: local("2026-03-10T11:00") });
    expect(times(plan([item("x", due), already], { changes: [ask] }))).toEqual(both);

    const later = new Date(local("2026-03-10T13:05"));
    expect(times(plan([item("x", due)], { changes: [ask], now: later }))).toEqual([due]);
    const back: NewMutation = { type: "item.remind", id: "x", at: null };
    expect(times(plan([item("x", due)], { changes: [ask, back] }))).toEqual([due]);
  });

  it("plans a time asked for after the item's last reminder", () => {
    const ask: NewMutation = { type: "item.remind", id: "x", at: local("2026-03-11T12:00") };
    const records = [
      item("x", local("2026-03-10T09:00")),
      reminded("x", { notifiedAt: local("2026-03-10T09:00") }),
    ];
    expect(times(plan(records, { changes: [ask] }))).toEqual([local("2026-03-11T12:00")]);
  });

  it("follows changes that are not sent yet", () => {
    const due = local("2026-03-11T15:00");
    const records = [
      item("tick", due),
      item("move", due),
      reminded("move", { notifiedAt: local("2026-03-11T15:00") }),
    ];
    const changes: NewMutation[] = [
      { type: "item.patch", id: "tick", patch: { status: "completed" } },
      { type: "item.patch", id: "move", patch: { deadline: local("2026-03-11T10:00") } },
      { type: "item.create", id: "new", bucketId: 1, title: "new", deadline: "2026-03-12" },
    ];
    expect(plan(records, { changes }).map((r) => [r.title, r.at.toISOString()])).toEqual([
      ["move", local("2026-03-11T10:00")],
      ["new", local("2026-03-12T09:00")],
    ]);
  });

  it("stays quick with many old repeating items", () => {
    const records = Array.from({ length: 300 }, (_, i) => item(`i${i}`, local("2024-01-01T09:00")));
    const rules = bucket(1, {
      rules: { repeat: "daily" },
      overdue: { notifyWhenOverdue: true, overdueRepeatHours: 1 },
    });
    const started = performance.now();
    expect(plan([rules, ...records])).toHaveLength(64);
    expect(performance.now() - started).toBeLessThan(2_000);
  });
});

describe("planAlarms", () => {
  const urgent = (id: string, deadline: string | null, more: Partial<WireItem> = {}) =>
    item(id, deadline, { urgent: true, ...more });

  it("rings for your open urgent items that are still ahead, earliest first", () => {
    const at = local("2026-03-10T18:00");
    const records = [
      urgent("later", local("2026-03-11T15:00")),
      urgent("sooner", at),
      item("not urgent", at),
      urgent("no date", null),
      urgent("done", at, { status: "completed" }),
      urgent("a friend's", at, { assigneeIds: [FRIEND] }),
      urgent("past", local("2026-03-09T18:00")),
      urgent("right now", NOW.toISOString()),
    ];
    expect(alarms(records).map(({ title }) => title)).toEqual(["sooner", "later"]);
    expect(alarms(records, { limit: 1 }).map(({ title }) => title)).toEqual(["sooner"]);
  });

  it("rings at the item's own time, also in quiet hours and with only earlier reminders", () => {
    const at = local("2026-03-10T23:30");
    const records = [
      bucket(1, { rules: { quietHours: { from: "22:00", to: "07:00" } } }),
      urgent("night", at, { reminderOffsets: [60] }),
    ];
    expect(times(alarms(records))).toEqual([at]);
  });

  it("rings for an all-day item when it usually reminds", () => {
    const day = local("2026-03-11T00:00");
    expect(times(alarms([urgent("day", day)]))).toEqual([local("2026-03-11T09:00")]);
    const records = [bucket(1, { rules: { notifyAt: "08:15" } }), urgent("day", day)];
    expect(times(alarms(records))).toEqual([local("2026-03-11T08:15")]);
  });

  it("has the id of the reminder for the same moment", () => {
    const records = [urgent("a", local("2026-03-10T18:00"), { reminderOffsets: [60, 0] })];
    expect(alarms(records)[0]?.id).toBe(plan(records)[1]?.id);
  });
});

describe("rungItems", () => {
  it("are your open urgent items whose alarm time has come", () => {
    const past = local("2026-03-10T11:00");
    const urgent = (id: string, deadline: string | null, more: Partial<WireItem> = {}) =>
      item(id, deadline, { urgent: true, ...more });
    const records = [
      urgent("snoozed", past),
      urgent("right now", NOW.toISOString()),
      urgent("ahead", local("2026-03-10T18:00")),
      urgent("done", past, { status: "completed" }),
      urgent("a friend's", past, { assigneeIds: [FRIEND] }),
      urgent("no date", null),
      item("not urgent", past),
    ];
    const rung = rungItems(inputOf(records));
    const titles = records.flatMap((record) =>
      record.entity === "item" && rung.has(record.data.id) ? [record.data.title] : []
    );
    expect(titles).toEqual(["snoozed", "right now"]);
  });

  it("leave out one that was just ticked or moved on this phone", () => {
    const records = [item("a", local("2026-03-10T11:00"), { urgent: true })];
    const id = [...rungItems(inputOf(records))][0] ?? "";
    expect(id).not.toBe("");
    const ticked: NewMutation = { type: "item.patch", id, patch: { status: "completed" } };
    expect(rungItems(inputOf(records, { changes: [ticked] })).size).toBe(0);
  });
});
