import { describe, expect, it } from "vitest";
import { describeRepeat, repeatLabel } from "@heycapy/core/items/repeat-label";
import { toggleRepeatDay } from "@heycapy/core/items/repeat";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";

const weekend: RecurringConfig = {
  enabled: true,
  frequency: "weekly",
  interval: 1,
  endDate: null,
  weekdays: [0, 6],
};

describe("weekend wording", () => {
  it("says every weekend, and weekends when it isn't every week", () => {
    expect(describeRepeat(weekend)).toBe("every weekend");
    expect(repeatLabel(weekend)).toBe("weekends");
    expect(describeRepeat({ ...weekend, interval: 2 })).toBe("every 2 weeks on weekends");
  });
});

it("picks and drops weekdays, and goes back to the deadline's own day with none left", () => {
  const monday = toggleRepeatDay({ ...weekend, weekdays: undefined }, 1);
  expect(monday.weekdays).toEqual([1]);
  expect(toggleRepeatDay(monday, 3).weekdays).toEqual([1, 3]);
  expect(toggleRepeatDay(monday, 1).weekdays).toBeUndefined();
});
