import { describe, expect, it } from "vitest";
import { REPEAT_PRESETS } from "@heycapy/core/items/constants";
import { describeRepeat, repeatLabel } from "@heycapy/core/items/repeat-label";
import { repeatPreset, toggleRepeatDay } from "@heycapy/core/items/repeat";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";

const daily: RecurringConfig = { enabled: true, frequency: "daily", interval: 1, endDate: null };
const weekend: RecurringConfig = {
  enabled: true,
  frequency: "weekly",
  interval: 1,
  endDate: null,
  weekdays: [0, 6],
};

describe("repeatPreset", () => {
  it("knows each preset's own config", () => {
    for (const { id, config } of REPEAT_PRESETS) expect(repeatPreset(config)).toBe(id);
  });

  it("takes the weekend days in either order", () => {
    expect(repeatPreset(weekend)).toBe("weekend");
    expect(repeatPreset({ ...weekend, weekdays: [6, 0] })).toBe("weekend");
  });

  it("is none for no repeat or a repeat that is switched off", () => {
    expect(repeatPreset(null)).toBeNull();
    expect(repeatPreset(undefined)).toBeNull();
    expect(repeatPreset({ ...daily, enabled: false })).toBeNull();
  });

  it("calls anything else custom", () => {
    expect(repeatPreset({ ...daily, interval: 2 })).toBeNull();
    expect(repeatPreset({ ...daily, endDate: "2031-06-01" })).toBeNull();
    expect(repeatPreset({ ...weekend, weekdays: [0, 6, 5] })).toBeNull();
    expect(repeatPreset({ ...weekend, weekdays: undefined })).toBeNull();
    expect(repeatPreset({ ...daily, frequency: "monthly" })).toBeNull();
  });
});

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
