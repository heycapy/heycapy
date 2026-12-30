import { describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { newDraft, type Draft } from "@/item-form/draft";
import type { Person } from "@/item-form/people";
import { withPickedDue, withTitle } from "@/item-form/title";
import { withUrgentTime } from "@/item-form/urgent-time";
import { clockText, minutesOf } from "@/item-form/when";

const ZONE = "Asia/Kolkata";
const people: Person[] = [{ userId: 1, name: "you", isYou: true, timezone: ZONE }];
const settings = { timezone: ZONE, quietHours: { from: "22:00", to: "07:00" } };
const TODAY = "2026-12-30";
const TOMORROW = "2026-12-31";
const at = (clock: string, day = TODAY) => new Date(`${day}T${clock}:00+05:30`);
const MORNING = at("07:00");
const LATE_MORNING = at("11:20");

const bucketWith = (rules: string) =>
  ({ id: 1, itemsRules: "{}", notificationsRules: rules }) as SyncedBucket;
const plain = (changed: Partial<Draft> = {}): Draft => ({
  ...newDraft(bucketWith("{}")),
  due: TODAY,
  ...changed,
});
const settle = (before: Draft, after: Draft, now: Date, rules = "{}") =>
  withUrgentTime(before, after, { bucket: bucketWith(rules), people, settings, now });
const turned = (draft: Draft, urgent: boolean, now: Date, rules?: string) =>
  settle(draft, { ...draft, urgent }, now, rules);
const clock = ({ due }: Draft) => {
  const minutes = minutesOf(due, ZONE);
  return minutes === null ? null : clockText(minutes);
};

describe("turning urgent on", () => {
  it("fills in the time all-day items ring at", () => {
    expect(turned(plain(), true, MORNING).due).toBe(at("09:00").toISOString());
    expect(clock(turned(plain(), true, MORNING, '{"notifyAt":"18:30"}'))).toBe("6:30 pm");
  });

  it("takes the next full hour once that is over today", () => {
    expect(clock(turned(plain(), true, LATE_MORNING))).toBe("12 pm");
    expect(clock(turned(plain(), true, at("09:00")))).toBe("10 am");
    expect(turned(plain(), true, at("23:20")).due).toBe(at("23:59").toISOString());
    expect(clock(turned(plain({ due: TOMORROW }), true, LATE_MORNING))).toBe("9 am");
  });

  it("keeps a time that is there, and needs a date", () => {
    const due = at("17:00").toISOString();
    expect(turned(plain({ due }), true, MORNING).due).toBe(due);
    expect(turned(plain({ due: "" }), true, MORNING).due).toBe("");
  });
});

describe("turning urgent off", () => {
  it("takes off only the time it filled in, also on another day", () => {
    const on = turned(plain(), true, MORNING);
    expect(turned(on, false, MORNING).due).toBe(TODAY);
    const moved = settle(on, withPickedDue(on, at("09:00", TOMORROW).toISOString(), ZONE), MORNING);
    expect(turned(moved, false, MORNING).due).toBe(TOMORROW);
    const five = at("17:00").toISOString();
    const picked = settle(on, withPickedDue(on, five, ZONE), MORNING);
    expect(turned(picked, false, MORNING).due).toBe(five);
  });
});

describe("while urgent is on", () => {
  const on = (now: Date) => turned(plain(), true, now);

  it("goes off when the time is taken off", () => {
    const off = settle(on(MORNING), withPickedDue(on(MORNING), TODAY, ZONE), MORNING);
    expect(off).toMatchObject({ urgent: false, due: TODAY, urgentTime: null });
  });

  it("gives a day typed in the title a time, and the first day its own again", () => {
    const typed = (draft: Draft, title: string) =>
      settle(draft, withTitle(draft, title, ZONE, LATE_MORNING), LATE_MORNING);
    const tomorrow = typed(on(LATE_MORNING), "pay rent tomorrow");
    expect(tomorrow).toMatchObject({ urgent: true, due: at("09:00", TOMORROW).toISOString() });
    expect(clock(typed(tomorrow, "pay rent tomorrow 5pm"))).toBe("5 pm");
    expect(typed(tomorrow, "pay rent").due).toBe(at("12:00").toISOString());
    const off = turned(tomorrow, false, LATE_MORNING);
    // A typed day has a time with or without urgent
    expect(off.due).toBe(tomorrow.due);
    expect(typed(off, "pay rent").due).toBe(TODAY);
  });

  it("finds a new time when its own is over on the day picked", () => {
    const tomorrow = turned(plain({ due: TOMORROW }), true, LATE_MORNING);
    const today = withPickedDue(tomorrow, at("09:00").toISOString(), ZONE);
    expect(clock(settle(tomorrow, today, LATE_MORNING))).toBe("12 pm");
  });

  it("leaves an all-day item from the web alone", () => {
    const web = plain({ urgent: true, duePicked: true });
    const renamed = { ...web, title: "call" };
    expect(settle(web, renamed, MORNING)).toBe(renamed);
    expect(settle(web, withPickedDue(web, TOMORROW, ZONE), MORNING).due).toBe(TOMORROW);
  });
});
