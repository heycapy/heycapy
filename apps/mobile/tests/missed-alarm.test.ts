import { describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { newDraft, type Draft } from "@/item-form/draft";
import type { Person } from "@/item-form/people";
import { missedAlarm } from "@/item-form/reminder-times";

const ZONE = "Asia/Kolkata";
const TWO_PM = new Date("2026-12-30T08:30:00.000Z");
const you: Person = { userId: 1, name: "you", isYou: true, timezone: ZONE };
const sam: Person = { userId: 2, name: "sam", isYou: false, timezone: "Europe/London" };
const settings = { timezone: ZONE, quietHours: { from: "22:00", to: "07:00" } };

function missed(changed: Partial<Draft>, rules = "{}", now = TWO_PM) {
  const bucket = { id: 1, itemsRules: "{}", notificationsRules: rules } as SyncedBucket;
  const draft = { ...newDraft(bucket), due: "2026-12-30", urgent: true, ...changed };
  return missedAlarm({ bucket, people: [you, sam], draft, settings, now });
}

describe("an urgent item whose alarm can't ring any more today", () => {
  it("says which time is over, by the time all-day items ring at", () => {
    expect(missed({})).toBe("9 am");
    expect(missed({}, '{"notifyAt":"13:30"}')).toBe("1:30 pm");
    expect(missed({}, '{"notifyAt":"18:00"}')).toBeNull();
    expect(missed({}, "{}", new Date("2026-12-30T03:29:00.000Z"))).toBeNull();
    expect(missed({}, "{}", new Date("2026-12-30T03:30:00.000Z"))).toBe("9 am");
  });

  it("goes by the item's own time when it has one", () => {
    expect(missed({ due: "2026-12-30T07:30:00.000Z" })).toBe("1 pm");
    expect(missed({ due: "2026-12-30T11:30:00.000Z" })).toBeNull();
  });

  it("says nothing for another day, without a date, or when it isn't urgent or yours", () => {
    expect(missed({ due: "2026-12-31" })).toBeNull();
    expect(missed({ due: "2026-12-29" })).toBeNull();
    expect(missed({ due: "" })).toBeNull();
    expect(missed({ urgent: false })).toBeNull();
    expect(missed({ assigned: [2] })).toBeNull();
  });
});
