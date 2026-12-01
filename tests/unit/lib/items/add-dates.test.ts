import { describe, expect, it } from "vitest";
import { addDateChips } from "@/lib/items/add-dates";

const labels = (now: Date) => addDateChips(now).map((c) => c.label);
const when = (deadline: string) => {
  const d = new Date(deadline);
  return { day: d.getDate(), hour: d.getHours(), minute: d.getMinutes() };
};

describe("date chips offered when adding", () => {
  it("offers the afternoon, tonight and tomorrow in the morning", () => {
    expect(labels(new Date(2031, 2, 7, 9, 0))).toEqual(["this afternoon", "tonight", "tomorrow"]);
  });

  it("drops the afternoon once it is less than an hour away", () => {
    expect(labels(new Date(2031, 2, 7, 12, 59))).toEqual(["this afternoon", "tonight", "tomorrow"]);
    expect(labels(new Date(2031, 2, 7, 13, 30))).toEqual(["tonight", "tomorrow"]);
  });

  it("offers tomorrow morning and afternoon once tonight is too close", () => {
    expect(labels(new Date(2031, 2, 7, 19, 30))).toEqual([
      "tomorrow morning",
      "tomorrow afternoon",
    ]);
    expect(labels(new Date(2031, 2, 7, 23, 50))).toEqual([
      "tomorrow morning",
      "tomorrow afternoon",
    ]);
  });

  it("sets the times each chip stands for", () => {
    const [afternoon, tonight, tomorrow] = addDateChips(new Date(2031, 2, 7, 9, 0));
    expect(when(afternoon.deadline)).toEqual({ day: 7, hour: 14, minute: 0 });
    expect(when(tonight.deadline)).toEqual({ day: 7, hour: 20, minute: 0 });
    expect(when(tomorrow.deadline)).toEqual({ day: 8, hour: 9, minute: 0 });

    const [morning, later] = addDateChips(new Date(2031, 2, 7, 22, 0));
    expect(when(morning.deadline)).toEqual({ day: 8, hour: 9, minute: 0 });
    expect(when(later.deadline)).toEqual({ day: 8, hour: 14, minute: 0 });
  });

  it("rolls over a month end", () => {
    const [morning] = addDateChips(new Date(2031, 2, 31, 22, 0));
    expect(new Date(morning.deadline).getMonth()).toBe(3);
    expect(new Date(morning.deadline).getDate()).toBe(1);
  });
});
