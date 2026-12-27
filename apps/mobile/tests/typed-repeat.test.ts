import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { CUSTOM_REPEAT, REPEAT_PRESETS } from "@heycapy/core/items/constants";
import { newDraft, titleOf, type Draft } from "@/item-form/draft";
import { withPickedDue, withPickedRepeat, withTitle } from "@/item-form/title";
import { findTitleRepeat } from "@/item-form/typed-repeat";
import { withMinutes } from "@/item-form/when";

const ZONE = "Asia/Kolkata";
// A Sunday
const NOON = new Date("2026-12-27T06:30:00.000Z");
const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = ZONE));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const bucket = { id: 1, itemsRules: "{}" } as SyncedBucket;
const typed = (title: string, from: Draft = newDraft(bucket)) => withTitle(from, title, ZONE, NOON);

describe("findTitleRepeat", () => {
  const read = (title: string) => {
    const found = findTitleRepeat(title);
    return found && [found.title, found.config.frequency, found.config.interval];
  };

  it("reads what comes after every", () => {
    expect(read("water plants every day")).toEqual(["water plants", "daily", 1]);
    expect(read("Every 2 weeks clean the car")).toEqual(["clean the car", "weekly", 2]);
    expect(read("backup every other month at home")).toEqual(["backup at home", "monthly", 2]);
    expect(findTitleRepeat("gym every wed 7am")).toMatchObject({
      config: { frequency: "weekly", weekdays: [3] },
      title: "gym 7am",
      dated: "gym wednesday 7am",
    });
    expect(findTitleRepeat("stand up every weekday")?.config.weekdays).toEqual([1, 2, 3, 4, 5]);
  });

  it("leaves names and unfinished titles alone", () => {
    for (const title of [
      "weekly report",
      "call everyone",
      "every day",
      "thank every daycare",
      "every 0 days run",
    ]) {
      expect(findTitleRepeat(title)).toBeNull();
    }
  });
});

describe("a repeat typed in the title", () => {
  it("is set together with the day and the time", () => {
    const draft = typed("call mum friday 5pm every week");
    expect(draft).toMatchObject({
      due: "2027-01-01T11:30:00.000Z",
      recurring: { frequency: "weekly" },
    });
    expect(titleOf(draft)).toBe("call mum");
    const weekday = typed("gym every friday 7am");
    expect(weekday).toMatchObject({
      due: "2027-01-01T01:30:00.000Z",
      recurring: { weekdays: [5] },
    });
    expect(titleOf(weekday)).toBe("gym");
  });

  it("reads a short day name like a full one", () => {
    expect(typed("gym every wed")).toMatchObject({ due: typed("gym every wednesday").due });
    expect(titleOf(typed("gym every wed"))).toBe("gym");
  });

  it("starts today, or on the first day it falls on", () => {
    expect(typed("water plants every day").due).toBe("2026-12-27");
    expect(typed("stand up every weekday").due).toBe("2026-12-28");
  });

  it("goes when its words go, and leaves what was there before", () => {
    const before = { ...newDraft(bucket), due: "2026-12-30" };
    const draft = typed("water plants every day", before);
    expect(draft).toMatchObject({ due: "2026-12-30", recurring: { frequency: "daily" } });
    expect(typed("water plants", draft)).toMatchObject({ due: "2026-12-30", recurring: null });
    expect(typed("water plants", typed("water plants every day"))).toMatchObject({
      due: "",
      recurring: null,
    });
  });

  it("stays out of the way of one picked by hand", () => {
    const daily = REPEAT_PRESETS[0].config;
    const picked = withPickedRepeat(newDraft(bucket), daily, ZONE, NOON);
    expect(picked.due).toBe("2026-12-27");
    const draft = typed("review every month", picked);
    expect(draft.recurring).toEqual(daily);
    expect(titleOf(draft)).toBe("review every month");
    expect(withPickedRepeat(draft, null, ZONE, NOON).recurring).toBeNull();
    expect(withPickedRepeat(newDraft(bucket), CUSTOM_REPEAT, ZONE, NOON).due).toBe("2026-12-27");
  });
});

describe("tapping after typing", () => {
  const friday = "2027-01-01";

  it("a time keeps the typed day and repeat, and takes their words out", () => {
    const draft = typed("call mum friday every week");
    const tapped = withPickedDue(draft, withMinutes(draft.due, 1080, ZONE, NOON), ZONE);
    expect(tapped).toMatchObject({
      title: "call mum",
      due: `${friday}T12:30:00.000Z`,
      recurring: { frequency: "weekly" },
    });
    // Typing on doesn't undo it
    expect(typed("call mum and dad", tapped)).toMatchObject({
      due: `${friday}T12:30:00.000Z`,
      recurring: { frequency: "weekly" },
    });
  });

  it("another day wins over the typed one, whose words stay", () => {
    const tapped = withPickedDue(typed("watch friday night lights"), "2026-12-28", ZONE);
    expect(tapped).toMatchObject({ title: "watch friday night lights", due: "2026-12-28" });
    expect(titleOf(tapped)).toBe("watch friday night lights");
  });

  it("taking the day off takes the repeat with it", () => {
    const tapped = withPickedDue(typed("run every day"), "", ZONE);
    expect(tapped).toMatchObject({ due: "", recurring: null });
    expect(typed("run every day now", tapped)).toMatchObject({ due: "", recurring: null });
  });
});
