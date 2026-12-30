import { describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { MAX_REMINDERS_PER_ITEM } from "@heycapy/core/reminders/constants";
import { newDraft, type Draft } from "@/item-form/draft";
import { menuOf, type CustomId, type MenuId } from "@/item-form/menus";
import type { Person } from "@/item-form/people";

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

it("a repeat of your own is a line in the menu, opened by tapping it", () => {
  const recurring = { enabled: true, frequency: "daily", interval: 2, endDate: null } as const;
  const repeat = open("repeat", { recurring });
  expect(repeat.ticked()).toEqual(["every 2 days"]);
  repeat.pick("every 2 days");
  expect(repeat.draft().recurring).toEqual(recurring);
  expect(repeat.customs).toEqual(["custom repeat"]);
  repeat.pick("every day");
  expect(repeat.ticked()).toEqual(["every day"]);
  expect(repeat.menu().map(({ label }) => label)).not.toContain("every 2 days");

  const ending = open("repeat", {
    recurring: { ...recurring, interval: 1, endDate: "2027-03-01" },
  });
  expect(ending.ticked()).toEqual(["every day until 1 mar 2027"]);
});

describe("the reminder menu", () => {
  it("starts from the bucket's own and takes the early ones on and off", () => {
    const reminders = open("reminders", { due: "2026-12-30T03:30:00.000Z" });
    expect(reminders.ticked()).toEqual(["1 hour before"]);
    reminders.pick("1 hour before");
    expect(reminders.draft().reminders).toEqual([0]);
    reminders.pick("no reminders");
    expect(reminders.ticked()).toEqual(["no reminders"]);
  });

  it("says only how long before, with one of your own among them", () => {
    const labels = open("reminders", { due: "2026-12-30T09:30:00.000Z", reminders: [45] })
      .menu()
      .map(({ label }) => label);
    expect(labels).toEqual([
      "no reminders",
      "15 min before",
      "45 min before",
      "1 hour before",
      "1 day before",
      "1 week before",
      "custom…",
    ]);
  });

  it("only lets go of one when there is no room for more", () => {
    const early = Array.from({ length: MAX_REMINDERS_PER_ITEM - 1 }, (_, i) => i + 1);
    const { menu } = open("reminders", { reminders: [...early, 0] });
    const others = menu().filter(({ label }) => label !== "no reminders");
    expect(others.every(({ picked, disabled }) => picked !== disabled)).toBe(true);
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
