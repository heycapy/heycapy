import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { When } from "@/item-form/when";
import { dayMenu, timeMenu } from "@/item-form/when-menus";

const ZONE = "Asia/Kolkata";
// Sunday, 12:00 in Kolkata
const NOON = new Date("2026-12-27T06:30:00.000Z");

const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = ZONE));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

function open(build: typeof dayMenu, first: When) {
  let value = first;
  let customs = 0;
  const menu = () =>
    build({
      value,
      zone: ZONE,
      now: NOON,
      onPick: (when) => void (value = when),
      onCustom: () => void customs++,
    });
  return {
    labels: () => menu().map(({ label }) => label),
    ticked: () => menu().flatMap(({ label, picked }) => (picked ? [label] : [])),
    pick: (start: string) =>
      menu()
        .find(({ label }) => label.startsWith(start))
        ?.onPick(),
    value: () => value,
    customs: () => customs,
  };
}

describe("the calendar's menu", () => {
  it("moves the day and keeps the time", () => {
    const days = open(dayMenu, "2026-12-27T12:30:00.000Z");
    expect(days.ticked()).toEqual(["today"]);
    days.pick("in a week");
    expect(days.value()).toBe("2027-01-03T12:30:00.000Z");
    expect(days.ticked()).toEqual(["in a week · sun 3 jan"]);
    days.pick("no date");
    expect(days.value()).toBe("");
    expect(days.ticked()).toEqual(["no date"]);
  });

  it("leaves any other day to the phone's calendar", () => {
    const days = open(dayMenu, "2026-12-27");
    days.pick("custom");
    expect([days.customs(), days.value()]).toEqual([1, "2026-12-27"]);
    expect(open(dayMenu, "2026-12-30").ticked()).toEqual(["custom…"]);
  });
});

describe("the clock's menu", () => {
  it("offers every time, also one that is over today", () => {
    const times = open(timeMenu, "2026-12-27");
    expect(times.labels()).toEqual(open(timeMenu, "2026-12-28").labels());
    times.pick("8 am");
    expect(times.value()).toBe("2026-12-27T02:30:00.000Z");
  });

  it("sets a time and takes it off, the day stays", () => {
    const times = open(timeMenu, "2026-12-27");
    expect(times.ticked()).toEqual(["no time"]);
    times.pick("5 pm");
    expect(times.value()).toBe("2026-12-27T11:30:00.000Z");
    expect(times.ticked()).toEqual(["5 pm"]);
    times.pick("no time");
    expect(times.value()).toBe("2026-12-27");
  });

  it("has no time to take off without a date", () => {
    const times = open(timeMenu, "");
    times.pick("no time");
    expect(times.value()).toBe("");
  });
});
