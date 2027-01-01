import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { repeatChoices } from "@heycapy/core/items/repeat-choices";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { daysFromToday } from "@heycapy/core/items/relative-day";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { Mutation } from "@heycapy/core/sync/protocol";
import { CUSTOM_REPEAT, LAST_DAY_OF_MONTH } from "@heycapy/core/items/constants";
import {
  buildItem,
  fieldHint,
  isUnwritten,
  newDraft,
  parseNumber,
  withDue,
  withRepeat,
  type Draft,
} from "@/item-form/draft";
import { assignedIds, clockFor, peopleIn, toggled } from "@/item-form/people";
import { withAssigned, withPickedDue, withPickedRepeat, withTitle } from "@/item-form/title";
import {
  allDay,
  asDate,
  cityOf,
  dayAfter,
  dayName,
  dayText,
  firstTime,
  minutesOf,
  timeText,
  todayIn,
  withDay,
  withMinutes,
} from "@/item-form/when";

const ID = "01900000-0000-7000-8000-000000000001";
const ZONE = "Asia/Kolkata";
const NOON = new Date("2026-12-27T06:30:00.000Z");

const zoneBefore = process.env.TZ;
beforeAll(() => {
  process.env.TZ = ZONE;
  vi.setSystemTime(NOON);
});
afterAll(() => {
  vi.useRealTimers();
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const price: FieldDef = {
  key: "price",
  label: "Price",
  type: "currency",
  currency: "₹",
  validation: { required: true, min: 1 },
};
const site: FieldDef = { key: "site", label: "Site", type: "url" };
const when: FieldDef = { key: "when", label: "When", type: "datetime" };

const bucket = (fields: FieldDef[] = [], itemsRules = "{}") =>
  ({ id: 4, itemsRules, fieldSchema: JSON.stringify({ fields }) }) as unknown as SyncedBucket;

const dueInDays = (due: string) =>
  daysFromToday(new Date(due.includes("T") ? due : `${due}T00:00`));

describe("buildItem", () => {
  const draft = {
    title: " buy milk ",
    notes: " ",
    due: "",
    recurring: null,
    usualRepeat: null,
    reminders: null,
    urgent: false,
    urgentTime: null,
    assigned: null,
    duePicked: false,
    dueBefore: null,
    repeatPicked: false,
    repeatTyped: false,
    properties: {},
  };

  it("makes a change the server's own check accepts", () => {
    const built = buildItem(bucket(), draft, [], ID);
    expect(built).toEqual({
      ok: true,
      mutation: {
        type: "item.create",
        id: ID,
        bucketId: 4,
        title: "buy milk",
        deadline: null,
        properties: null,
        description: undefined,
      },
    });
    if (built.ok) expect(Mutation.safeParse({ ...built.mutation, seq: 1 }).success).toBe(true);
  });

  it("sends urgent only when it is on, as older servers refuse it", () => {
    expect(buildItem(bucket(), draft, [], ID)).not.toHaveProperty("mutation.urgent", false);
    const built = buildItem(bucket(), { ...draft, urgent: true }, [], ID);
    expect(built).toHaveProperty("mutation.urgent", true);
    if (built.ok) expect(Mutation.safeParse({ ...built.mutation, seq: 1 }).success).toBe(true);
  });

  it("needs a title and every required field", () => {
    expect(buildItem(bucket(), { ...draft, title: "  " }, [], ID)).toMatchObject({ ok: false });
    expect(buildItem(bucket([price]), draft, [], ID)).toEqual({
      ok: false,
      error: "Price is required",
    });
  });

  it("refuses values the field doesn't allow", () => {
    const build = (properties: Record<string, unknown>) =>
      buildItem(bucket([price, site]), { ...draft, properties }, [], ID).ok;
    expect(build({ price: 5 })).toBe(true);
    expect(build({ price: 0 })).toBe(false);
    expect(build({ price: NaN })).toBe(false);
    expect(build({ price: 5, site: "nope" })).toBe(false);
  });

  it("leaves out fields that were emptied again", () => {
    const properties = { price: 5, site: " ", when: "" };
    expect(buildItem(bucket([price, site, when]), { ...draft, properties }, [], ID)).toMatchObject({
      ok: true,
      mutation: { properties: { price: 5 } },
    });
  });

  it("sends a repeat the server's own check accepts", () => {
    for (const recurring of [
      CUSTOM_REPEAT,
      ...repeatChoices("2026-12-30", null).map((c) => c.config),
    ]) {
      const built = buildItem(bucket(), { ...draft, due: "2026-12-30", recurring }, [], ID);
      expect(built).toMatchObject({ ok: true, mutation: { recurring } });
      if (built.ok) expect(Mutation.safeParse({ ...built.mutation, seq: 1 }).success).toBe(true);
    }
  });

  it("sends picked reminders, and none at all, but leaves the bucket's own to the bucket", () => {
    const remindersOf = (reminders: number[] | null) => {
      const built = buildItem(bucket(), { ...draft, due: "2026-12-30", reminders }, [], ID);
      if (!built.ok) throw new Error(built.error);
      const parsed = Mutation.parse({ ...built.mutation, seq: 1 });
      return parsed.type === "item.create" ? parsed.reminders : null;
    };
    expect(remindersOf([1440, 0])).toEqual([1440, 0]);
    expect(remindersOf([])).toEqual([]);
    expect(remindersOf(null)).toBeUndefined();
  });

  it("takes a date and time picked for a field", () => {
    const picked = withDay("", "2026-12-30", "required", ZONE, NOON);
    const properties = { when: picked };
    expect(buildItem(bucket([when]), { ...draft, properties }, [], ID).ok).toBe(true);
  });
});

describe("repeat", () => {
  const lastDay = { ...CUSTOM_REPEAT, anchorDay: LAST_DAY_OF_MONTH };

  it("on the month's last day moves the date there and keeps the time", () => {
    expect(withRepeat("2027-02-10", lastDay, ZONE).due).toBe("2027-02-28");
    expect(withRepeat("2026-12-30T03:30:00.000Z", lastDay, ZONE).due).toBe(
      "2026-12-31T03:30:00.000Z"
    );
    const moved = withDue({ due: "2027-02-28", recurring: lastDay }, "2027-04-03", ZONE);
    expect(moved).toEqual({ due: "2027-04-30", recurring: lastDay });
  });

  it("leaves the date alone otherwise, and goes when the date is cleared", () => {
    const monthly = withRepeat("2027-02-10", CUSTOM_REPEAT, ZONE);
    expect(monthly).toEqual({ due: "2027-02-10", recurring: CUSTOM_REPEAT });
    expect(withDue(monthly, "", ZONE)).toEqual({ due: "", recurring: null });
    const pinned = { due: "2027-02-15", recurring: { ...CUSTOM_REPEAT, anchorDay: 15 } };
    expect(withDue(pinned, "2027-02-20", ZONE).recurring?.anchorDay).toBe(20);
    expect(withDue(pinned, "2027-02-15T10:00:00.000Z", ZONE).recurring?.anchorDay).toBe(15);
  });
});

it("starts with the bucket's own due date, or today without one", () => {
  expect(newDraft(bucket()).due).toBe("2026-12-27");
  const rules = JSON.stringify({ defaultDeadlineOffsetDays: 3 });
  expect(newDraft(bucket([], rules)).due).toBe("2026-12-30");
});

it("reads numbers with either decimal mark and refuses unclear ones", () => {
  expect(["", " 3.50 ", "3,5", "-2", "1,000", "1,000.50", "abc"].map(parseNumber)).toEqual([
    undefined,
    3.5,
    3.5,
    -2,
    NaN,
    NaN,
    NaN,
  ]);
});

it("says what a field needs", () => {
  expect(fieldHint(price)).toBe("required · ₹ · at least 1");
  expect(fieldHint(site)).toBe("");
});

describe("when", () => {
  const nine = "2026-12-30T03:30:00.000Z";

  it("a picked day is a whole day, and keeps a time when the day changes", () => {
    expect(withDay("", "2026-12-30", "optional", ZONE, NOON)).toBe("2026-12-30");
    expect(withDay("2026-12-30", "2026-12-31", "optional", ZONE, NOON)).toBe("2026-12-31");
    expect(withDay(nine, "2026-12-31", "optional", ZONE, NOON)).toBe("2026-12-31T03:30:00.000Z");
    expect(allDay(nine, ZONE)).toBe("2026-12-30");
    expect(withDay("", "2026-12-30", "required", ZONE, NOON)).toBe(nine);
  });

  it("a time goes on the day it has, also midnight and late in the evening", () => {
    expect(withMinutes("2026-12-30", 540, ZONE, NOON)).toBe(nine);
    expect(withMinutes(nine, 17 * 60 + 45, ZONE, NOON)).toBe("2026-12-30T12:15:00.000Z");
    expect(withMinutes(nine, 5, ZONE, NOON)).toBe("2026-12-29T18:35:00.000Z");
    expect([nine, "2026-12-30", ""].map((when) => minutesOf(when, ZONE))).toEqual([
      540,
      null,
      null,
    ]);
  });

  it("a time without a day is the next one to come", () => {
    // It is noon
    expect(withMinutes("", 18 * 60, ZONE, NOON)).toBe("2026-12-27T12:30:00.000Z");
    expect(withMinutes("", 9 * 60, ZONE, NOON)).toBe("2026-12-28T03:30:00.000Z");
  });

  it("knows which day it is on that clock", () => {
    expect(todayIn(new Date("2026-12-26T20:00:00.000Z"), ZONE)).toBe("2026-12-27");
  });

  it("names a day the short way, with the year only when it is needed", () => {
    const names = ["2026-12-27", "2026-12-28", "2027-01-04", "2027-12-20", "2025-12-30"];
    expect(names.map((day) => dayName(day, ZONE, NOON))).toEqual([
      "today",
      "tomorrow",
      "mon 4 jan",
      "mon 20 dec 2027",
      "tue 30 dec 2025",
    ]);
  });

  it("opens the clock on a time that is still to come", () => {
    expect(firstTime("2026-12-27", ZONE, NOON)).toBe(900);
    expect(firstTime("2026-12-28", ZONE, NOON)).toBe(480);
    const late = new Date("2026-12-27T17:10:00.000Z");
    expect(firstTime("2026-12-27", ZONE, late)).toBe(23 * 60 + 40);
    expect(firstTime("2026-12-27", ZONE, new Date("2026-12-27T18:00:00.000Z"))).toBe(1439);
  });

  it("counts days on over a month's end", () => {
    expect([dayAfter("2026-12-30", 3), dayAfter("2028-02-28", 1)]).toEqual([
      "2027-01-02",
      "2028-02-29",
    ]);
  });

  it("a date field holds only the day", () => {
    expect(withDay("", "2026-12-30", "never", ZONE, NOON)).toBe("2026-12-30");
  });

  it("reads as the list does", () => {
    expect([dayText(nine, ZONE), timeText(nine, ZONE)]).toEqual(["Wed 30/12/26", "9:00 am"]);
  });
});

describe("people", () => {
  const member = (userId: number, username: string | null, timezone?: string, bucketId = 4) =>
    ({ entity: "bucket_member", data: { bucketId, userId, username, timezone } }) as StoredRecord;
  const LONDON = "Europe/London";
  const people = peopleIn(
    [member(3, "zoe"), member(2, "sam", LONDON), member(1, "me", ZONE), member(9, "x", ZONE, 5)],
    4,
    1
  );

  it("lists a bucket's members, you first, also ones stored before timezones were sent", () => {
    expect(people.map((p) => [p.name, p.timezone])).toEqual([
      ["you", ZONE],
      ["sam", LONDON],
      ["zoe", "UTC"],
    ]);
    expect(peopleIn([member(2, null)], 4, 1)[0]?.name).toBe("someone");
  });

  it("goes from everyone to some, to no one, and back to everyone", () => {
    const withoutZoe = toggled(people, null, 3);
    expect(withoutZoe).toEqual([1, 2]);
    expect(toggled(people, withoutZoe, 3)).toBeNull();
    expect(toggled(people, [2], 2)).toEqual([]);
    expect(assignedIds(people, [2, 77])).toEqual([2]);
  });

  it("keeps the time on the clock when an item becomes one other person's", () => {
    const nineHere = "2026-12-30T03:30:00.000Z";
    const draft = { ...newDraft(bucket()), due: nineHere, duePicked: true };
    const forSam = withAssigned(draft, people, [2], NOON);
    expect(forSam).toMatchObject({ due: "2026-12-30T09:00:00.000Z", assigned: [2] });
    expect(withAssigned(forSam, people, null, NOON).due).toBe(nineHere);
    const wholeDay = { ...draft, due: "2026-12-30" };
    expect(withAssigned(wholeDay, people, [2], NOON).due).toBe("2026-12-30");
  });

  it("shows and changes a time on their clock in the pickers", () => {
    const zone = clockFor(people, [2]);
    const due = "2026-12-30T09:00:00.000Z";
    expect([dayText(due, zone), timeText(due, zone)]).toEqual(["Wed 30/12/26", "9:00 am"]);
    expect(asDate(due, zone)).toEqual(new Date(2026, 11, 30, 9, 0));
    expect(withMinutes(due, 23 * 60 + 30, zone, NOON)).toBe("2026-12-30T23:30:00.000Z");
    expect(withDay(due, "2026-12-31", "optional", zone, NOON)).toBe("2026-12-31T09:00:00.000Z");
    expect(cityOf("America/New_York")).toBe("New York");
  });

  it("sends who it is for and whose clock it is on, and neither when it is for everyone", () => {
    const base = { ...newDraft(bucket()), title: "call", due: "2026-12-30T09:00:00.000Z" };
    const sent = (assigned: number[] | null) => {
      const built = buildItem(bucket(), { ...base, assigned }, people, ID);
      if (!built.ok) throw new Error(built.error);
      const parsed = Mutation.parse({ ...built.mutation, seq: 1 });
      return parsed.type === "item.create" ? [parsed.assigneeIds, parsed.clock] : null;
    };
    expect(sent([2])).toEqual([[2], LONDON]);
    expect(sent([1, 2])).toEqual([[1, 2], undefined]);
    expect(sent([])).toEqual([[], undefined]);
    expect(sent(null)).toEqual([undefined, undefined]);
  });

  it("reads a date typed in the title again when the clock changes", () => {
    const draft = newDraft(bucket());
    const at5 = withTitle(draft, "call tomorrow 5pm", ZONE, NOON);
    expect(at5.due).toBe("2026-12-28T11:30:00.000Z");
    expect(withAssigned(at5, people, [2], NOON).due).toBe("2026-12-28T17:00:00.000Z");
    const soon = withTitle(draft, "call in 30 min", ZONE, NOON);
    expect(withAssigned(soon, people, [2], NOON).due).toBe(soon.due);
  });
});

it("starts an item added from the today list with today's date", () => {
  const rules = '{"defaultDeadlineOffsetDays":7}';
  expect(dueInDays(newDraft(bucket([], rules), true).due)).toBe(0);
  expect(dueInDays(newDraft(bucket([], rules)).due)).toBe(7);
});

it("a new item with nothing written in it has nothing to add, whatever its date", () => {
  const draft = newDraft(bucket());
  expect(isUnwritten({ ...draft, title: "  ", due: "2027-01-05", properties: { plan: "" } })).toBe(
    true
  );
  expect(isUnwritten({ ...draft, title: "milk" })).toBe(false);
  expect(isUnwritten({ ...draft, notes: "two litres" })).toBe(false);
  expect(isUnwritten({ ...draft, properties: { paid: false } })).toBe(false);
});

describe("a date typed in the title", () => {
  const start = { ...newDraft(bucket()), due: "2026-12-30" };
  const type = (title: string, draft = start) => withTitle(draft, title, ZONE, NOON);

  it("sets the due date and leaves the title when the item is added", () => {
    const typed = type("pay rent tomorrow 5pm");
    expect(typed.due).toBe("2026-12-28T11:30:00.000Z");
    expect(buildItem(bucket(), typed, [], ID)).toMatchObject({
      ok: true,
      mutation: { title: "pay rent", deadline: "2026-12-28T11:30:00.000Z" },
    });
  });

  it("gives the earlier date back when the words are deleted", () => {
    const typed = type("pay rent friday", type("pay rent tomorrow"));
    expect(typed.dueBefore).toBe("2026-12-30");
    expect(type("pay rent", typed)).toEqual({ ...start, title: "pay rent" });
  });

  it("changes nothing once a date was picked, and stays in the title", () => {
    const picked = { ...start, duePicked: true };
    const typed = type("pay rent tomorrow", picked);
    expect(typed.due).toBe("2026-12-30");
    expect(buildItem(bucket(), typed, [], ID)).toMatchObject({
      mutation: { title: "pay rent tomorrow", deadline: "2026-12-30" },
    });
  });

  it("drops a repeat only when no date is left", () => {
    const daily = { ...CUSTOM_REPEAT, frequency: "daily" as const };
    const noDate = { ...start, due: "" };
    const typed = { ...type("water plants tomorrow", noDate), recurring: daily };
    expect(type("water plants friday", typed).recurring).toEqual(daily);
    expect(type("water plants", typed)).toMatchObject({ due: "", recurring: null });
  });
});

describe("a bucket whose items repeat every year", () => {
  const birthdays = bucket([], '{"defaultRepeat":"yearly"}');
  const yearly = { enabled: true, frequency: "yearly", interval: 1, endDate: null };
  const build = (draft: Draft) => buildItem(birthdays, { ...draft, title: "mira" }, [], ID, NOON);

  it("starts a new item with it, and gets it back after a typed one is deleted", () => {
    const draft = newDraft(birthdays);
    expect(draft.recurring).toEqual(yearly);
    const typed = withTitle(draft, "mira every week", ZONE, NOON);
    expect(typed.recurring).toMatchObject({ frequency: "weekly" });
    expect(withTitle(typed, "mira", ZONE, NOON).recurring).toEqual(yearly);
  });

  it("gets it back with a new date, but not once it was taken off", () => {
    const noDate = withPickedDue(newDraft(birthdays), "", ZONE);
    expect(noDate.recurring).toBeNull();
    expect(withPickedDue(noDate, "2027-03-14", ZONE).recurring).toEqual(yearly);
    const once = withPickedRepeat(newDraft(birthdays), null, ZONE, NOON);
    expect(withPickedDue(once, "2027-03-14", ZONE).recurring).toBeNull();
  });

  it("saves a date that has passed as the next one, and keeps it when it doesn't repeat", () => {
    const passed = withPickedDue(newDraft(birthdays), "1995-03-14", ZONE);
    expect(build(passed)).toMatchObject({
      mutation: { deadline: "2027-03-14", recurring: { frequency: "yearly", anchorDay: 14 } },
    });
    expect(build({ ...passed, recurring: null })).toMatchObject({
      mutation: { deadline: "1995-03-14" },
    });
  });
});
