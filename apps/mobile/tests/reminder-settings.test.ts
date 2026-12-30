import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALL_DAY_REMINDER_CLOCK, ALL_DAY_REMINDER_MINS } from "@heycapy/core/reminders/constants";
import { parseClock } from "@heycapy/core/time/zoned";
import type { ReminderSettingsPatch } from "@heycapy/core/reminders/settings";
import { remindersText } from "@heycapy/core/reminders/early";
import { reminderChoices } from "@/item-form/reminder-choices";
import type { Result } from "@/server/request";
import { clockName, clockOf, dateOf } from "@/settings/clock";
import { createSaver } from "@/settings/saver";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const WAIT = 700;
const quiet = (from: string): ReminderSettingsPatch => ({ quietHours: { from, to: "07:00" } });

function saver(send: (patch: ReminderSettingsPatch) => Promise<Result<undefined>>) {
  const onSaved = vi.fn();
  const onFailed = vi.fn();
  const sent = vi.fn(send);
  return {
    ...createSaver({ send: sent, waitMs: WAIT, onSaved, onFailed }),
    sent,
    onSaved,
    onFailed,
  };
}
const accepts = async (): Promise<Result<undefined>> => ({ ok: true, value: undefined });

describe("saving reminder settings", () => {
  it("sends only what a wheel stops on, together with what else changed", async () => {
    const { change, sent, onSaved } = saver(accepts);
    change(quiet("21:00"));
    await vi.advanceTimersByTimeAsync(WAIT - 1);
    change(quiet("20:00"));
    change({ defaultReminders: [15] });
    await vi.advanceTimersByTimeAsync(WAIT);
    expect(sent.mock.calls).toEqual([[{ ...quiet("20:00"), defaultReminders: [15] }]]);
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("sends at once when the page closes, and nothing twice", async () => {
    const { change, flush, sent } = saver(accepts);
    change(quiet("21:00"));
    await flush();
    await flush();
    await vi.advanceTimersByTimeAsync(WAIT * 2);
    expect(sent).toHaveBeenCalledOnce();
  });

  it("waits for the request before it, so the last change arrives last", async () => {
    let finish = () => {};
    const { change, flush, sent } = saver(
      () => new Promise((resolve) => (finish = () => resolve({ ok: true, value: undefined })))
    );
    change(quiet("21:00"));
    void flush();
    change(quiet("20:00"));
    const last = flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toHaveBeenCalledOnce();
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toHaveBeenLastCalledWith(quiet("20:00"));
    finish();
    await last;
  });

  it("says why when it wasn't saved, and still sends the next change", async () => {
    const answers: Result<undefined>[] = [
      { ok: false, error: "no connection" },
      { ok: true, value: undefined },
    ];
    const { change, flush, onSaved, onFailed } = saver(async () => answers.shift() ?? accepts());
    change(quiet("21:00"));
    await flush();
    expect(onFailed).toHaveBeenCalledWith("no connection");
    change(quiet("20:00"));
    await flush();
    expect(onSaved).toHaveBeenCalledOnce();
  });
});

describe("times of day", () => {
  it("come back from the wheel as they went in", () => {
    for (const clock of ["00:00", "07:05", "12:00", "23:59"]) {
      expect(clockOf(dateOf(clock))).toBe(clock);
    }
    expect(["22:00", "07:30"].map(clockName)).toEqual(["10 pm", "7:30 am"]);
  });
});

it("shows the time all-day items use when none was picked", () => {
  expect(parseClock(ALL_DAY_REMINDER_CLOCK)).toBe(ALL_DAY_REMINDER_MINS);
});

describe("the usual reminders", () => {
  const pick = (reminders: number[], label: string) => {
    let next = reminders;
    const choice = reminderChoices({
      reminders,
      onChange: (changed) => (next = changed),
    }).find((each) => each.label === label);
    choice?.onPick();
    return next;
  };

  it("say how many early ones there are, or that there are none at all", () => {
    expect([[], [0], [60], [60, 0], [1440, 60, 15, 0]].map(remindersText)).toEqual([
      "no reminders",
      "only when it's due",
      "1 set",
      "1 set",
      "3 set",
    ]);
  });

  it("always come with the one when it is due", () => {
    expect(pick([0], "1 hour before")).toEqual([60, 0]);
    expect(pick([60, 0], "1 hour before")).toEqual([0]);
    expect(pick([60], "15 min before")).toEqual([60, 15, 0]);
    expect(pick([], "1 day before")).toEqual([1440, 0]);
  });

  it("are all off with one choice, which brings the usual one back", () => {
    expect(pick([60, 0], "no reminders")).toEqual([]);
    expect(pick([], "no reminders")).toEqual([0]);
  });

  it("include one set elsewhere, and stop at the most an item can have", () => {
    const choices = reminderChoices({ reminders: [45, 30, 15, 0], onChange: () => {} });
    const early = choices.filter(({ label }) => label !== "no reminders");
    expect(early.filter(({ picked }) => picked)).toHaveLength(3);
    expect(early.every(({ picked, disabled }) => picked !== disabled)).toBe(true);
  });
});
