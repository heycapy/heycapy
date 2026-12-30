import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useInlineDraft } from "@/components/buckets/useInlineDraft";
import type { BucketMember } from "@/lib/buckets/members";
import type { InlineDraft } from "@heycapy/core/items/edit-draft";

const TODAY = "2026-12-30";
const you: BucketMember = {
  userId: 1,
  isYou: true,
  timezone: "UTC",
  username: "you",
  avatar: null,
  role: "member",
  joinedAt: new Date(0),
  place: "UTC",
  remindable: true,
};
const sam: BucketMember = { ...you, userId: 2, isYou: false, timezone: "Asia/Kolkata" };
const lee: BucketMember = { ...you, userId: 3, isYou: false, timezone: "Europe/London" };

const allDay: InlineDraft = {
  title: "pay rent",
  description: "",
  deadline: TODAY,
  recurring: null,
  status: "active",
  reminders: null,
  urgent: false,
  assigneeIds: [2],
  properties: {},
};

const open = (changed: Partial<InlineDraft> = {}, notifyAt = "") =>
  renderHook(() => useInlineDraft({ ...allDay, ...changed }, [you, sam, lee], notifyAt)).result;
const noTime = { hour: "", min: "00", ampm: "am" } as const;

// 7:00 am in Kolkata, the clock the item is on
beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-12-30T01:30:00Z") }));
afterEach(() => void vi.useRealTimers());

describe("turning urgent on", () => {
  it("fills in the time all-day items remind at, on the item's clock", () => {
    const usual = open();
    act(() => usual.current.changeUrgent(true));
    expect(usual.current.time).toEqual({ hour: "9", min: "00", ampm: "am" });
    expect(usual.current.draft.deadline).toBe("2026-12-30T03:30:00.000Z");

    const own = open({}, "18:30");
    act(() => own.current.changeUrgent(true));
    expect(own.current.time).toEqual({ hour: "6", min: "30", ampm: "pm" });
  });

  it("takes the next full hour once that is over", () => {
    vi.setSystemTime(new Date("2026-12-30T05:50:00Z"));
    const result = open();
    act(() => result.current.changeUrgent(true));
    expect(result.current.time).toEqual({ hour: "12", min: "00", ampm: "pm" });
  });

  it("keeps a time that is there", () => {
    const deadline = "2026-12-30T11:30:00.000Z";
    const result = open({ deadline });
    act(() => result.current.changeUrgent(true));
    act(() => result.current.changeUrgent(false));
    expect(result.current.draft).toMatchObject({ deadline, urgent: false });
  });
});

describe("the time urgent filled in", () => {
  it("goes again with urgent, and urgent goes with it", () => {
    const result = open();
    act(() => result.current.changeUrgent(true));
    act(() => result.current.changeUrgent(false));
    expect(result.current.draft).toMatchObject({ deadline: TODAY, urgent: false });

    act(() => result.current.changeUrgent(true));
    act(() => result.current.pickClock(noTime));
    expect(result.current.draft).toMatchObject({ deadline: TODAY, urgent: false });
  });

  it("stays the same time for someone on another clock", () => {
    const result = open();
    act(() => result.current.changeUrgent(true));
    act(() => result.current.changeAssignees([3]));
    expect(result.current.draft.deadline).toBe("2026-12-30T09:00:00.000Z");
    act(() => result.current.changeUrgent(false));
    expect(result.current.draft.deadline).toBe(TODAY);
  });
});

it("an urgent item saved without a time is left alone", () => {
  const result = open({ urgent: true });
  act(() => result.current.update({ ...result.current.draft, title: "pay the rent" }));
  expect(result.current.draft).toMatchObject({ deadline: TODAY, urgent: true });
});
