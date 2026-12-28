import { dueClock, dueDate } from "@heycapy/core/items/due-label";
import type { SyncedItem } from "@heycapy/core/items/list";
import { daysFromToday } from "@heycapy/core/items/relative-day";
import { QUICK_REMIND_OPTIONS, type QuickRemindChoice } from "@heycapy/core/reminders/constants";
import type { NewMutation } from "@heycapy/core/sync/types";
import { deadlineValue } from "@heycapy/core/time/editor";
import { dayAfter, todayIn, withDay } from "@/item-form/when";
import { isOpen } from "./items";

// Without anyone to remind there is no reminder to move
export const canRemind = (item: SyncedItem) => isOpen(item) && item.assigneeIds.length > 0;

export const choiceLabel = (choice: QuickRemindChoice): string =>
  (QUICK_REMIND_OPTIONS.find(({ value }) => value === choice)?.label ?? choice).toLowerCase();

export const actionLabel = (choice: QuickRemindChoice): string =>
  choice === "tomorrow" ? "move to tomorrow" : `remind again in ${choiceLabel(choice)}`;

// The same time tomorrow. Whole-day items and ones without a date get the whole day
export function moveToTomorrow(item: SyncedItem, zone: string, now: Date): NewMutation {
  const due = item.deadline ? deadlineValue(item.deadline, item.deadlineTimezone) : "";
  const tomorrow = dayAfter(todayIn(now, zone), 1);
  const deadline = due ? withDay(due, tomorrow, "optional", zone, now) : tomorrow;
  return { type: "item.move", id: item.id, deadline, clock: zone };
}

// The date stays. Without one there is nothing to remind about, so the item gets that time as its date
export function remindLater(item: SyncedItem, at: Date, zone: string): NewMutation[] {
  const { id } = item;
  const when = at.toISOString();
  const remind: NewMutation = { type: "item.remind", id, at: when };
  return item.deadline
    ? [remind]
    : [{ type: "item.patch", id, patch: { deadline: when, clock: zone } }, remind];
}

// Back to `item` as it was, with the reminder that was moved before, if one was still waiting
export function undoRemindLater(item: SyncedItem, now: Date): NewMutation {
  const { id, deadline, remindNotBefore } = item;
  if (!deadline) return { type: "item.patch", id, patch: { deadline: null } };
  const before = remindNotBefore && remindNotBefore > now ? remindNotBefore.toISOString() : null;
  return { type: "item.remind", id, at: before };
}

// "6:49 pm", "tomorrow 6:49 pm"
export function remindText(at: Date, now: Date): string {
  const days = daysFromToday(at, now);
  const day = days === 0 ? "" : days === 1 ? "tomorrow " : `${dueDate(at)} `;
  return `${day}${dueClock(at)}`;
}
