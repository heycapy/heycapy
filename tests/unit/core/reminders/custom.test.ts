import { describe, it, expect } from "vitest";
import { customReminder, describeReminder, withReminder } from "@heycapy/core/reminders/custom";

describe("describeReminder", () => {
  it("names the deadline itself by the kind of date", () => {
    expect(describeReminder(0, false)).toBe("at time");
    expect(describeReminder(0, true)).toBe("on the day");
  });

  it("uses the largest unit that fits exactly", () => {
    expect(describeReminder(15, false)).toBe("15 min before");
    expect(describeReminder(60, false)).toBe("1 hour before");
    expect(describeReminder(90, false)).toBe("90 min before");
    expect(describeReminder(120, false)).toBe("2 hours before");
    expect(describeReminder(1440, true)).toBe("1 day before");
    expect(describeReminder(2880, false)).toBe("2 days before");
    expect(describeReminder(10080, false)).toBe("1 week before");
    expect(describeReminder(14 * 1440, false)).toBe("2 weeks before");
  });
});

describe("picking reminders", () => {
  it("keeps them furthest first and once each", () => {
    expect(withReminder([60, 0], 1440)).toEqual([1440, 60, 0]);
    expect(withReminder([60, 0], 60)).toEqual([60, 0]);
  });

  it("takes an amount in a unit, up to 90 days", () => {
    expect(customReminder("3", 60)).toEqual({ ok: true, mins: 180 });
    expect(customReminder("90", 1440)).toEqual({ ok: true, mins: 129600 });
    expect(customReminder("91", 1440)).toEqual({ ok: false, error: "up to 90 days before" });
    for (const amount of ["", "0", "x"]) expect(customReminder(amount, 60).ok).toBe(false);
  });
});
