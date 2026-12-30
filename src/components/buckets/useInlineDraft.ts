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
import { withUrgentTime } from "@heycapy/core/items/urgent-time";
import type { BucketMember } from "@/lib/buckets/members";
import { deadlineDate, moveClock, timeOfDeadline } from "@heycapy/core/time/editor";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { useItemClock } from "./useItemClock";

export function useInlineDraft(
  initial: InlineDraft,
  members: BucketMember[],
  notifyAt: string,
  onChange?: (draft: InlineDraft) => void
) {
  const [draft, setDraft] = useState(initial);
  const draftRef = useRef(initial);
  const urgentTimeRef = useRef<number | null>(null);
  const clock = useItemClock(members, draft.assigneeIds);
  const zone = clock.zone;
  const [remembered, setRemembered] = useState<ClockTime>(() =>
    timeOfDeadline(initial.deadline, zone)
  );

  const time: TimeValue = timeOf(draft.deadline, zone, remembered);
  const datePart = deadlineDate(draft.deadline, zone);

  function update(next: InlineDraft, on = zone) {
    const urgentTime = urgentTimeRef.current;
    const { urgentTime: settledTime, ...settled } = withUrgentTime(
      { ...draftRef.current, urgentTime },
      { ...next, urgentTime },
      { zone: on, notifyAt, now: new Date() }
    );
    urgentTimeRef.current = settledTime;
    draftRef.current = settled;
    setDraft(settled);
    onChange?.(settled);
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
    const deadline = pickTime(current.deadline, next, zone);
    // An alarm can't ring without a time, so taking it off turns urgent off
    update({ ...current, deadline, urgent: current.urgent && deadline.includes("T") });
  }

  function changeRepeat(next: RecurringConfig | null) {
    update({ ...draft, ...pickRepeat(draft, next, time, zone) });
  }

  function changeAssignees(assigneeIds: number[]) {
    const current = draftRef.current;
    const next = clock.zoneFor(assigneeIds);
    update({ ...current, assigneeIds, deadline: moveClock(current.deadline, zone, next) }, next);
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
    update({ ...draft, deadline: moveClock(draft.deadline, zone, timezone) }, timezone);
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
