import { describe, expect, it } from "vitest";
import { describeRepeat, repeatLabel } from "@heycapy/core/items/repeat-label";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";

const weekly: RecurringConfig = { enabled: true, frequency: "weekly", interval: 1, endDate: null };

describe("repeat wording", () => {
  it("names the picked days, Monday first", () => {
    const days = { ...weekly, weekdays: [5, 1, 3] };
    expect(describeRepeat(days)).toBe("every week on mon, wed, fri");
    expect(repeatLabel(days)).toBe("mon, wed, fri");
  });

  it("calls Monday to Friday weekdays", () => {
    const weekdays = { ...weekly, weekdays: [1, 2, 3, 4, 5] };
    expect(describeRepeat(weekdays)).toBe("every weekday");
    expect(repeatLabel(weekdays)).toBe("weekdays");
  });

  it("mentions the interval when it isn't every week", () => {
    const biweekly = { ...weekly, interval: 2, weekdays: [1, 5] };
    expect(describeRepeat(biweekly)).toBe("every 2 weeks on mon, fri");
    expect(repeatLabel(biweekly)).toBe("mon, fri, every 2 weeks");
  });

  it("says last day for monthly on day 31, and stays plain otherwise", () => {
    const lastDay: RecurringConfig = { ...weekly, frequency: "monthly", anchorDay: 31 };
    expect(describeRepeat(lastDay)).toBe("every month on the last day");
    expect(repeatLabel(lastDay)).toBe("monthly, last day");
    expect(repeatLabel({ ...lastDay, interval: 2 })).toBe("every 2 months, last day");
    expect(describeRepeat({ ...weekly, frequency: "daily", interval: 3 })).toBe("every 3 days");
    expect(repeatLabel(weekly)).toBe("weekly");
  });

  it("keeps the interval in the short form (every 3 days is not daily)", () => {
    expect(repeatLabel({ ...weekly, frequency: "daily", interval: 3 })).toBe("every 3 days");
  });

  it("uses no · inside, since item rows separate their parts with it", () => {
    const labels = [
      repeatLabel({ ...weekly, interval: 2, weekdays: [1, 5] }),
      repeatLabel({ ...weekly, frequency: "monthly", anchorDay: 31 }),
    ];
    for (const label of labels) expect(label).not.toContain("·");
  });
});
