import { describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { MAX_REMINDERS_PER_ITEM } from "@heycapy/core/reminders/constants";
import { newDraft, type Draft } from "@/item-form/draft";
import { menuOf, type CustomId, type MenuId } from "@/item-form/menus";
import type { Person } from "@/item-form/people";
import { reminderTimes } from "@/item-form/reminder-times";

const ZONE = "Asia/Kolkata";
const NOON = new Date("2026-12-27T06:30:00.000Z");
const bucket = {
  id: 1,
  itemsRules: "{}",
  notificationsRules: '{"defaultReminders":[0,60]}',
} as SyncedBucket;
const you: Person = { userId: 1, name: "you", isYou: true, timezone: ZONE };
const sam: Person = { userId: 2, name: "sam", isYou: false, timezone: ZONE };

function open(id: MenuId, changed: Partial<Draft> = {}) {
  let draft: Draft = { ...newDraft(bucket), due: "2026-12-30", duePicked: true, ...changed };
  const customs: (CustomId | null)[] = [];
  const menu = () =>
    menuOf(id, {
      bucket,
      people: [you, sam],
      draft,
      now: NOON,
      timeOf: reminderTimes({ bucket, people: [you], draft, settings: undefined, now: NOON }),
      onChange: (next) => void (draft = { ...draft, ...next }),
      onCustom: (custom) => void customs.push(custom),
    });
  return {
    menu,
    customs,
    draft: () => draft,
    ticked: () =>
      menu()
        .filter((choice) => choice.picked)
        .map((choice) => choice.label),
    pick: (label: string) =>
      menu()
        .find((choice) => choice.label === label)
        ?.onPick(),
  };
}

describe("the repeat menu", () => {
  it("ticks one choice at a time, never at first", () => {
    const repeat = open("repeat");
    expect(repeat.ticked()).toEqual(["never"]);
    repeat.pick("every wed");
    expect(repeat.ticked()).toEqual(["every wed"]);
    repeat.pick("never");
    expect(repeat.draft().recurring).toBeNull();
    expect(repeat.customs).toEqual([null, null]);
  });

  it("opens custom with a repeat to change, and keeps the one there is", () => {
    const repeat = open("repeat");
    repeat.pick("custom…");
    expect(repeat.draft().recurring).not.toBeNull();
    expect(repeat.customs).toEqual(["custom repeat"]);

    const daily = open("repeat");
    daily.pick("every day");
    const before = daily.draft().recurring;
    daily.pick("custom…");
    expect(daily.draft().recurring).toEqual(before);
  });
});

describe("the reminder menu", () => {
  it("starts from the bucket's own and takes them on and off", () => {
    const reminders = open("reminders", { due: "2026-12-30T03:30:00.000Z" });
    const [first = "", second = ""] = reminders.ticked();
    expect(reminders.ticked()).toHaveLength(2);
    reminders.pick(second);
    expect(reminders.ticked()).toEqual([first]);
    reminders.pick(first);
    expect(reminders.draft().reminders).toEqual([]);
  });

  it("says when each one goes out", () => {
    const labels = open("reminders", { due: "2026-12-30T09:30:00.000Z" })
      .menu()
      .map(({ label }) => label);
    expect(labels).toEqual([
      "when it's due · 3 pm",
      "15 min before · 2:45 pm",
      "1 hour before · 2 pm",
      "1 day before · tue 29 dec, 3 pm",
      "1 week before · wed 23 dec 2026, 3 pm",
      "custom…",
    ]);
  });

  it("only lets go of one when there is no room for more", () => {
    const full = Array.from({ length: MAX_REMINDERS_PER_ITEM }, (_, i) => i + 1);
    const { menu } = open("reminders", { reminders: full });
    expect(menu().every(({ picked, disabled }) => picked !== disabled)).toBe(true);
  });
});

it("the people menu goes from everyone to one and back", () => {
  const people = open("for");
  expect(people.ticked()).toEqual(["you", "sam"]);
  people.pick("you");
  expect(people.draft().assigned).toEqual([2]);
  people.pick("you");
  expect(people.draft().assigned).toBeNull();
});
