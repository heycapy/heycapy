import { describe, expect, it } from "vitest";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { monthName, moveMonth, spokenDay, weekdayOf, weeksOf } from "@/item-form/month";
import { isChoice, repeatChoices } from "@/item-form/repeat-choices";

describe("the calendar", () => {
  it("starts weeks on monday and fills only the month's own days", () => {
    const weeks = weeksOf("2026-12");
    expect(weeks[0]).toEqual([
      null,
      ...["01", "02", "03", "04", "05", "06"].map((day) => `2026-12-${day}`),
    ]);
    expect(weeks.at(-1)?.slice(2)).toEqual(
      ["2026-12-30", "2026-12-31", null, null, null].slice(0, 5)
    );
    expect(weeksOf("2027-02")).toHaveLength(4);
    expect(weeksOf("2028-02").flat().filter(Boolean)).toHaveLength(29);
    expect(weeksOf("2026-08")).toHaveLength(6);
  });

  it("moves over the end of a year both ways", () => {
    expect([moveMonth("2026-12", 1), moveMonth("2026-01", -1)]).toEqual(["2027-01", "2025-12"]);
  });

  it("names months and days", () => {
    expect(monthName("2026-12")).toBe("december 2026");
    expect(spokenDay("2026-12-30")).toBe("wed 30 december 2026");
    expect(weekdayOf("2026-12-27")).toBe(0);
  });
});

describe("repeat choices", () => {
  const repeat = (changed: Partial<RecurringConfig>): RecurringConfig => ({
    enabled: true,
    frequency: "monthly",
    interval: 1,
    endDate: null,
    ...changed,
  });
  const chosen = (day: string, value: RecurringConfig) =>
    repeatChoices(day, value)
      .filter((choice) => isChoice(choice, value, day))
      .map(({ label, hint }) => [label, hint].filter(Boolean).join(" "));

  it("say which day of the due date they fall on", () => {
    expect(repeatChoices("2026-12-22", null).map(({ hint }) => hint)).toEqual([
      undefined,
      "mon to fri",
      "sat and sun",
      "on tue",
      "on the 22nd",
      "on 22 december",
    ]);
    const nth = (day: string) => repeatChoices(day, null)[4]?.hint;
    expect(["01", "03", "11", "13", "21", "31"].map((d) => nth(`2026-12-${d}`))).toEqual([
      "on the 1st",
      "on the 3rd",
      "on the 11th",
      "on the 13th",
      "on the 21st",
      "on the last day",
    ]);
  });

  it("tick exactly the one a repeat is", () => {
    const day = "2026-12-30";
    expect(chosen(day, repeat({ frequency: "daily" }))).toEqual(["every day"]);
    expect(chosen(day, repeat({ frequency: "weekly" }))).toEqual(["every week on wed"]);
    expect(chosen(day, repeat({ frequency: "weekly", weekdays: [3] }))).toEqual([
      "every week on wed",
    ]);
    expect(chosen(day, repeat({ frequency: "weekly", weekdays: [5, 1, 2, 3, 4] }))).toEqual([
      "every weekday mon to fri",
    ]);
    expect(chosen(day, repeat({ anchorDay: 30 }))).toEqual(["every month on the 30th"]);
  });

  it("leave an interval, an end or other days to custom", () => {
    const day = "2026-12-30";
    expect(chosen(day, repeat({ interval: 2 }))).toEqual([]);
    expect(chosen(day, repeat({ endDate: "2027-06-01" }))).toEqual([]);
    expect(chosen(day, repeat({ frequency: "weekly", weekdays: [1, 4] }))).toEqual([]);
  });

  it("offer both days when the item was moved off its own", () => {
    const value = repeat({ anchorDay: 31 });
    const months = repeatChoices("2027-02-28", value).filter((c) => c.label === "every month");
    expect(months.map(({ hint }) => hint)).toEqual(["on the 28th", "on the last day"]);
    expect(chosen("2027-02-28", value)).toEqual(["every month on the last day"]);
  });
});
