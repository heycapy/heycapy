import { describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { newDraft, type Draft } from "@/item-form/draft";
import type { Person } from "@/item-form/people";
import {
  reminderMoment,
  reminderTimes,
  reminderTimeText,
  remindsYou,
} from "@/item-form/reminder-times";

const ZONE = "Asia/Kolkata";
const NOON = new Date("2026-12-27T06:30:00.000Z");
const THREE_PM = "2026-12-30T09:30:00.000Z";
const you: Person = { userId: 1, name: "you", isYou: true, timezone: ZONE };
const sam: Person = { userId: 2, name: "sam", isYou: false, timezone: "Europe/London" };
const QUIET = { timezone: ZONE, quietHours: { from: "22:00", to: "07:00" } };

function textOf(mins: number, changed: Partial<Draft>, rules = "{}", settings = QUIET) {
  const bucket = { id: 1, itemsRules: "{}", notificationsRules: rules } as SyncedBucket;
  const draft = { ...newDraft(bucket), ...changed };
  const time = reminderTimes({ bucket, people: [you, sam], draft, settings, now: NOON })(mins);
  return time && reminderTimeText(time);
}

describe("when a reminder goes out", () => {
  it("leaves out the day when it is the item's own", () => {
    expect(textOf(30, { due: THREE_PM })).toBe("2:30 pm");
    expect(textOf(1440, { due: THREE_PM })).toBe("tue 29 dec, 3 pm");
    expect(textOf(2 * 1440, { due: THREE_PM })).toBe("tomorrow, 3 pm");
  });

  it("counts an all-day item from its reminder time", () => {
    expect(textOf(0, { due: "2026-12-30" })).toBe("9 am");
    expect(textOf(60, { due: "2026-12-30" }, '{"notifyAt":"10:30"}')).toBe("10:30 am");
  });

  it("waits for the quiet hours to end", () => {
    expect(textOf(9 * 60, { due: THREE_PM })).toBe("7 am");
  });

  it("is read on the clock of the one other person it is for, without your quiet hours", () => {
    expect(textOf(0, { due: THREE_PM, assigned: [2] })).toBe("9:30 am");
    expect(textOf(9 * 60, { due: THREE_PM, assigned: [2] })).toBe("12:30 am");
  });

  it("is nothing without a date", () => {
    expect(textOf(0, { due: "" })).toBeNull();
  });
});

it("reads as a sentence", () => {
  expect(reminderMoment({ day: null, clock: "3 pm" })).toBe("at 3 pm");
  expect(reminderMoment({ day: "tomorrow", clock: "3 pm" })).toBe("tomorrow at 3 pm");
  expect(reminderMoment({ day: "tue 29 dec", clock: "3 pm" })).toBe("on tue 29 dec at 3 pm");
});

it("knows whether you are among those it is for", () => {
  expect(remindsYou([you, sam], null)).toBe(true);
  expect(remindsYou([you, sam], [2])).toBe(false);
});
