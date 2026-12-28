import { useRef, useState } from "react";
import type { TimeValue } from "@/components/ui/TimeField";
import {
  pickDate,
  pickRepeat,
  pickTime,
  timeOf,
  type ClockTime,
  type InlineDraft,
} from "@heycapy/core/items/edit-draft";
import type { BucketMember } from "@/lib/buckets/members";
import { deadlineDate, moveClock, timeOfDeadline } from "@heycapy/core/time/editor";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { useItemClock } from "./useItemClock";

export function useInlineDraft(
  initial: InlineDraft,
  members: BucketMember[],
  onChange?: (draft: InlineDraft) => void
) {
  const [draft, setDraft] = useState(initial);
  const draftRef = useRef(initial);
  const clock = useItemClock(members, draft.assigneeIds);
  const zone = clock.zone;
  const [remembered, setRemembered] = useState<ClockTime>(() =>
    timeOfDeadline(initial.deadline, zone)
  );

  const time: TimeValue = timeOf(draft.deadline, zone, remembered);
  const datePart = deadlineDate(draft.deadline, zone);

  function update(next: InlineDraft) {
    draftRef.current = next;
    setDraft(next);
    onChange?.(next);
  }

  // These read the live draft, so a title edit and a pick in the same event don't undo each other
  function pickDay(date: string) {
    const current = draftRef.current;
    const picked = pickDate(current, date, time, zone, new Date());
    if (!current.deadline) setRemembered(picked.time);
    update({ ...current, deadline: picked.deadline, recurring: picked.recurring });
  }

  function pickClock(next: TimeValue) {
    const current = draftRef.current;
    setRemembered(next);
    update({ ...current, deadline: pickTime(current.deadline, next, zone) });
  }

  function changeRepeat(next: RecurringConfig | null) {
    update({ ...draft, ...pickRepeat(draft, next, time, zone) });
  }

  function changeAssignees(assigneeIds: number[]) {
    const current = draftRef.current;
    update({
      ...current,
      assigneeIds,
      deadline: moveClock(current.deadline, zone, clock.zoneFor(assigneeIds)),
    });
  }

  function changeUrgent(urgent: boolean) {
    update({ ...draftRef.current, urgent });
  }

  function setProperty(key: string, value: unknown) {
    update({ ...draft, properties: { ...draft.properties, [key]: value } });
  }

  function clearProperty(key: string) {
    const properties = { ...draftRef.current.properties };
    delete properties[key];
    update({ ...draftRef.current, properties });
  }

  function pickZone(timezone: string) {
    clock.pick(timezone);
    update({ ...draft, deadline: moveClock(draft.deadline, zone, timezone) });
  }

  return {
    draft,
    draftRef,
    update,
    clock,
    time,
    datePart,
    pickDay,
    pickClock,
    changeRepeat,
    changeAssignees,
    changeUrgent,
    setProperty,
    clearProperty,
    pickZone,
  };
}

export type InlineDraftState = ReturnType<typeof useInlineDraft>;
