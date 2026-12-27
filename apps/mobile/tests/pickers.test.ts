import { describe, expect, it } from "vitest";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { spokenDay, weekdayOf } from "@/item-form/month";
import { isChoice, isCustom, repeatChoices } from "@/item-form/repeat-choices";
import { clockText } from "@/item-form/when";

it("names days", () => {
  expect(spokenDay("2026-12-30")).toBe("wed 30 december 2026");
  expect(weekdayOf("2026-12-27")).toBe(0);
  expect([0, 720, 1080, 465].map(clockText)).toEqual(["12 am", "12 pm", "6 pm", "7:45 am"]);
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
