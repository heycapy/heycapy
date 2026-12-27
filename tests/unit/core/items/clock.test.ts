import { expect, it } from "vitest";
import { assigneeClock } from "@heycapy/core/items/clock";

const members = [
  { userId: 1, isYou: true, timezone: "Asia/Kolkata" },
  { userId: 2, isYou: false, timezone: "Europe/London" },
  { userId: 3, isYou: false, timezone: "UTC" },
];

it("is the clock of the one other person an item is for", () => {
  expect(assigneeClock(members, [2])).toBe("Europe/London");
});

it("is your own for yourself, several people, no one, or someone whose clock isn't known", () => {
  for (const ids of [[1], [1, 2], [2, 3], [], [3], [99]]) {
    expect(assigneeClock(members, ids)).toBeNull();
  }
});
