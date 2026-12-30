import { describe, it, expect } from "vitest";
import { customReminder, describeReminder, withReminder } from "@heycapy/core/reminders/custom";

describe("describeReminder", () => {
  it("uses the largest unit that fits exactly", () => {
    expect(describeReminder(15)).toBe("15 min before");
    expect(describeReminder(60)).toBe("1 hour before");
    expect(describeReminder(90)).toBe("90 min before");
    expect(describeReminder(120)).toBe("2 hours before");
    expect(describeReminder(1440)).toBe("1 day before");
    expect(describeReminder(2880)).toBe("2 days before");
    expect(describeReminder(10080)).toBe("1 week before");
    expect(describeReminder(14 * 1440)).toBe("2 weeks before");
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
