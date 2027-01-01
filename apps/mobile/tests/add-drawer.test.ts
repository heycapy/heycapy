import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { every } from "@heycapy/core/items/repeat-choices";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { detailsOf, dueText } from "@/item-form/details";
import { newDraft, type Draft } from "@/item-form/draft";
import type { Person } from "@/item-form/people";
import { withBucketChanged, withTitle } from "@/item-form/title";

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

const bucket = {
  id: 1,
  itemsRules: "{}",
  notificationsRules: '{"defaultReminders":[0,60]}',
} as SyncedBucket;
const withFields = {
  ...bucket,
  fieldSchema: { fields: [{ key: "site", label: "site", type: "text" }] },
} as unknown as SyncedBucket;
const you: Person = { userId: 1, name: "you", isYou: true, timezone: ZONE };
const sam: Person = { userId: 2, name: "sam", isYou: false, timezone: "Europe/London" };
const people = [you, sam];
const draft = (changed: Partial<Draft> = {}): Draft => ({ ...newDraft(bucket), ...changed });
const details = (changed: Partial<Draft>, among = people) =>
  detailsOf(withFields, draft(changed), among, ZONE, NOON);

describe("the buttons under the title", () => {
  it("offer reminders only with a date, and people only when shared", () => {
    const ids = (changed: Partial<Draft>, among: Person[]) =>
      details(changed, among).map(({ id }) => id);
    expect(ids({ due: "" }, [you])).toEqual(["due", "repeat", "more"]);
    expect(ids({ due: "2026-12-28" }, people)).toEqual([
      "due",
      "repeat",
      "reminders",
      "for",
      "more",
    ]);
  });

  it("offer more only for a bucket with fields of its own", () => {
    const plain = detailsOf(bucket, draft({ due: "" }), [you], ZONE, NOON);
    expect(plain.map(({ id }) => id)).toEqual(["due", "repeat"]);
  });

  it("say what is set", () => {
    const daily = every("daily");
    const shown = details({
      due: "2026-12-28",
      recurring: daily,
      assigned: [2],
      reminders: [],
      properties: { price: 0, site: " " },
    });
    expect(shown.map(({ name, value, set }) => [name, value, set])).toEqual([
      ["due", "tomorrow", true],
      ["repeat", "every day", true],
      ["their early reminder", "no reminders", true],
      ["for", "sam", true],
      ["more details", "", true],
    ]);
  });

  it("light up for what differs from the bucket's own, and for early reminders", () => {
    expect(details({ due: "2026-12-28", properties: { site: " " } }).map((d) => d.set)).toEqual([
      true,
      false,
      true,
      false,
      false,
    ]);
    expect(details({ due: "2026-12-28" })[2]).toMatchObject({
      name: "early reminder",
      value: "1 set",
    });
    const onlyDue = { ...withFields, notificationsRules: "{}" };
    const [, , reminders] = detailsOf(onlyDue, draft({ due: "2026-12-28" }), people, ZONE, NOON);
    expect(reminders).toMatchObject({ value: "only when due", set: false });
    expect(details({ due: "2026-12-28T09:30:00.000Z", reminders: [45] })[2]?.value).toBe("1 set");
  });
});

it("names a near day and dates a far one", () => {
  expect(dueText("2026-12-27", ZONE, NOON)).toBe("today");
  expect(dueText("2026-12-28T11:30:00.000Z", ZONE, NOON)).toBe("tomorrow 5:00 pm");
  expect(dueText("2027-02-10", ZONE, NOON)).toBe("Wed 10/02/27");
});

describe("moving a new item to another bucket", () => {
  const USUAL = { due: "2026-12-30", usualRepeat: null };
  const YEARLY = { enabled: true, frequency: "yearly", interval: 1, endDate: null } as const;
  const WEEKLY = { ...YEARLY, frequency: "weekly" } as const;

  it("takes over the new bucket's usual repeat, unless one was picked", () => {
    const birthdays = { due: "2026-12-30", usualRepeat: YEARLY };
    for (const duePicked of [true, false]) {
      const plain = draft({ due: "2026-12-28", duePicked });
      const moved = withBucketChanged(plain, [you], [you], birthdays, NOON);
      expect(moved.recurring).toEqual(YEARLY);
      expect(withBucketChanged(moved, [you], [you], USUAL, NOON).recurring).toBeNull();

      const picked = { ...plain, recurring: WEEKLY, repeatPicked: true };
      expect(withBucketChanged(picked, [you], [you], birthdays, NOON).recurring).toEqual(WEEKLY);
    }
  });

  it("keeps what was typed, and starts people and fields again", () => {
    const before = draft({
      title: "call",
      notes: "ask",
      due: "2026-12-28",
      duePicked: true,
      reminders: [30],
      assigned: [1],
      properties: { price: 3 },
    });
    expect(withBucketChanged(before, people, [you], USUAL, NOON)).toEqual({
      ...before,
      assigned: null,
      properties: {},
    });
  });

  it("takes the new bucket's usual date, unless one was typed", () => {
    const moved = (title: string) =>
      withBucketChanged(
        withTitle(draft({ due: "2026-12-27" }), title, ZONE, NOON),
        [you],
        [you],
        USUAL,
        NOON
      );
    expect(moved("call").due).toBe("2026-12-30");
    expect(moved("call tomorrow").due).toBe("2026-12-28T03:30:00.000Z");
    expect(moved("call tomorrow").dueBefore).toBe("2026-12-30");
  });

  it("reads the time on your clock again when it was for someone elsewhere", () => {
    // 5 pm in London
    const theirs = withTitle(draft({ assigned: [2] }), "call friday 5pm", sam.timezone, NOON);
    expect(theirs.due).toBe("2027-01-01T17:00:00.000Z");
    const moved = withBucketChanged(theirs, people, [you], USUAL, NOON);
    expect(moved.due).toBe("2027-01-01T11:30:00.000Z");
  });
});
