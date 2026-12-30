import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useInlineDraft } from "@/components/buckets/useInlineDraft";
import { useTitleDate } from "@/components/buckets/useTitleDate";
import type { BucketMember } from "@/lib/buckets/members";
import type { InlineDraft } from "@heycapy/core/items/edit-draft";

const member = (userId: number, isYou: boolean, timezone: string): BucketMember => ({
  userId,
  isYou,
  timezone,
  username: `user ${userId}`,
  avatar: null,
  role: "member",
  joinedAt: new Date(0),
  place: timezone,
  remindable: true,
});
const members = [member(1, true, "UTC"), member(2, false, "Asia/Kolkata")];

const draft: InlineDraft = {
  title: "",
  description: "",
  deadline: "",
  recurring: null,
  status: "active",
  reminders: null,
  urgent: false,
  assigneeIds: [2],
  properties: {},
};

it("a time typed in the title shows as typed when the item is on someone else's clock", () => {
  const { result } = renderHook(() => useTitleDate(useInlineDraft(draft, members, ""), false));
  act(() => {
    const { state } = result.current;
    state.update({ ...state.draft, title: "call mum friday 5pm" });
  });
  expect(result.current.state.clock.zone).toBe("Asia/Kolkata");
  expect(result.current.state.time).toEqual({ hour: "5", min: "00", ampm: "pm" });
});
