import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { onComingDate, usualRepeat } from "@heycapy/core/items/usual-repeat";

const YEARLY_BUCKET = '{"defaultRepeat":"yearly"}';
const ZONE = "Asia/Kolkata";
const NOW = new Date("2027-06-10T12:00:00+05:30");
const yearly = usualRepeat(YEARLY_BUCKET);

const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = ZONE));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const coming = (deadline: string, recurring = yearly, rules = YEARLY_BUCKET) =>
  onComingDate({ deadline, recurring }, rules, ZONE, NOW);

describe("the usual repeat of a bucket", () => {
  it("is there only when the bucket has one", () => {
    expect(yearly).toEqual({ enabled: true, frequency: "yearly", interval: 1, endDate: null });
    for (const rules of ["{}", null, '{"defaultRepeat":"hourly"}', "broken"]) {
      expect(usualRepeat(rules)).toBeNull();
    }
  });
});

describe("the coming date", () => {
  it.each([
    ["earlier this year", "2027-03-14", "2028-03-14"],
    ["in the year of birth, still to come", "1995-09-02", "2027-09-02"],
    ["in the year of birth, already passed", "1995-03-14", "2028-03-14"],
    ["in the year of birth, today", "1995-06-10", "2027-06-10"],
  ])("moves a date %s", (_, picked, next) => {
    expect(coming(picked).deadline).toBe(next);
  });

  it.each(["2027-06-10", "2027-06-11", "2029-01-01", "", "2027-06-10T03:30:00.000Z"])(
    "leaves %s, which is today, later or nothing",
    (picked) => expect(coming(picked)).toEqual({ deadline: picked, recurring: yearly })
  );

  it("keeps the time of day", () => {
    expect(coming("2026-03-14T03:30:00.000Z").deadline).toBe("2028-03-14T03:30:00.000Z");
  });

  it("remembers a leap day", () => {
    const leap = onComingDate(
      { deadline: "1996-02-29", recurring: yearly },
      YEARLY_BUCKET,
      ZONE,
      new Date("2027-01-05T12:00:00+05:30")
    );
    expect(leap).toMatchObject({ deadline: "2027-02-28", recurring: { anchorDay: 29 } });
  });

  it("leaves past dates alone without a repeat, and in every other bucket", () => {
    expect(coming("2027-03-14", null).deadline).toBe("2027-03-14");
    expect(coming("2027-03-14", yearly, "{}").deadline).toBe("2027-03-14");
  });
});
