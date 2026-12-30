import { describe, expect, it } from "vitest";
import {
  isFull,
  remindersText,
  withEarly,
  withNoneToggled,
  withoutEarly,
} from "@heycapy/core/reminders/early";

describe("early reminders", () => {
  it("always come with the one when it is due", () => {
    expect(withEarly([0], 60)).toEqual([60, 0]);
    expect(withEarly([], 60)).toEqual([60, 0]);
    expect(withEarly([60], 15)).toEqual([60, 15, 0]);
    expect(withoutEarly([60, 0], 60)).toEqual([0]);
    expect(withoutEarly([60], 60)).toEqual([0]);
  });

  it("leave one place for the one when it is due", () => {
    expect(isFull([60, 15, 0])).toBe(false);
    expect(isFull([60, 30, 15, 0])).toBe(true);
    expect(isFull([60, 30, 15])).toBe(true);
  });

  it("are all off with one choice, which brings the usual one back", () => {
    expect(withNoneToggled([60, 0])).toEqual([]);
    expect(withNoneToggled([])).toEqual([0]);
  });

  it("are said by how many there are", () => {
    expect([[], [0], [60], [60, 15, 0]].map(remindersText)).toEqual([
      "no reminders",
      "only when it's due",
      "1 set",
      "2 set",
    ]);
  });
});
