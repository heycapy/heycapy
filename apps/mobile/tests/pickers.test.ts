import { describe, expect, it } from "vitest";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { weekdayOf } from "@heycapy/core/time/day";
import {
  endChoices,
  endText,
  isChoice,
  isCustom,
  monthDays,
  onMonthDay,
  repeatChoices,
} from "@heycapy/core/items/repeat-choices";
import { clockText } from "@/item-form/when";

const repeat = (changed: Partial<RecurringConfig>): RecurringConfig => ({
  enabled: true,
  frequency: "monthly",
  interval: 1,
  endDate: null,
  ...changed,
});

it("names days", () => {
  expect(weekdayOf("2026-12-27")).toBe(0);
  expect([0, 720, 1080, 465].map(clockText)).toEqual(["12 am", "12 pm", "6 pm", "7:45 am"]);
});

describe("when a repeat ends", () => {
  it("counts from the due date, on the last day of a shorter month", () => {
    expect(endChoices("2026-12-31")).toEqual([
      { label: "never", end: null },
      { label: "in 1 month · 31 jan", end: "2027-01-31" },
      { label: "in 3 months · 31 mar", end: "2027-03-31" },
      { label: "in 6 months · 30 jun", end: "2027-06-30" },
      { label: "in 1 year · 31 dec", end: "2027-12-31" },
    ]);
    expect(endChoices("2027-11-30")[2]?.end).toBe("2028-02-29");
  });

  it("is said in full, as it can be years away", () => {
    expect([null, undefined, "2028-02-29"].map(endText)).toEqual(["never", "never", "29 feb 2028"]);
  });
});

describe("repeat choices", () => {
  const chosen = (day: string, value: RecurringConfig) =>
    repeatChoices(day, value)
      .filter((choice) => isChoice(choice, value, day))
      .map(({ label }) => label);

  it("say which day of the due date they fall on", () => {
    expect(repeatChoices("2026-12-22", null).map(({ label }) => label)).toEqual([
      "every day",
      "every weekday",
      "every tue",
      "monthly on the 22nd",
      "every 22 dec",
    ]);
    const nth = (day: string) => repeatChoices(day, null)[3]?.label;
    expect(["01", "03", "11", "13", "21", "31"].map((d) => nth(`2026-12-${d}`))).toEqual([
      "monthly on the 1st",
      "monthly on the 3rd",
      "monthly on the 11th",
      "monthly on the 13th",
      "monthly on the 21st",
      "monthly on the last day",
    ]);
  });

  it("tick exactly the one a repeat is", () => {
    const day = "2026-12-30";
    expect(chosen(day, repeat({ frequency: "daily" }))).toEqual(["every day"]);
    expect(chosen(day, repeat({ frequency: "weekly" }))).toEqual(["every wed"]);
    expect(chosen(day, repeat({ frequency: "weekly", weekdays: [3] }))).toEqual(["every wed"]);
    expect(chosen(day, repeat({ frequency: "weekly", weekdays: [5, 1, 2, 3, 4] }))).toEqual([
      "every weekday",
    ]);
    expect(chosen(day, repeat({ anchorDay: 30 }))).toEqual(["monthly on the 30th"]);
  });

  it("leave an interval, an end or other days to custom", () => {
    const day = "2026-12-30";
    expect(chosen(day, repeat({ interval: 2 }))).toEqual([]);
    expect(chosen(day, repeat({ endDate: "2027-06-01" }))).toEqual([]);
    expect(chosen(day, repeat({ frequency: "weekly", weekdays: [1, 4] }))).toEqual([]);
  });

  it("offer both days when the item was moved off its own", () => {
    const value = repeat({ anchorDay: 31 });
    expect(repeatChoices("2027-02-28", value).map(({ label }) => label)).toEqual(
      expect.arrayContaining(["monthly on the 28th", "monthly on the last day"])
    );
    expect(chosen("2027-02-28", value)).toEqual(["monthly on the last day"]);
    expect(isCustom(value, "2027-02-28")).toBe(false);
    expect(isCustom(repeat({ interval: 2 }), "2027-02-28")).toBe(true);
  });
});

describe("the days of a custom monthly repeat", () => {
  const labels = (day: string, value: RecurringConfig) =>
    monthDays(day, value).map(({ label }) => label);

  it("start with the due date's own", () => {
    expect(labels("2026-12-15", repeat({}))).toEqual(["the 15th", "the last day"]);
    expect(labels("2026-12-31", repeat({}))).toEqual(["the last day"]);
    expect(labels("2026-12-20", repeat({ anchorDay: 15 }))).toEqual([
      "the 20th",
      "the 15th",
      "the last day",
    ]);
  });

  it("are only named when they aren't the due date's own", () => {
    expect(onMonthDay(repeat({ anchorDay: 31 }), "2026-12-15", 15).anchorDay).toBeUndefined();
    expect(onMonthDay(repeat({}), "2026-12-15", 31).anchorDay).toBe(31);
  });
});
