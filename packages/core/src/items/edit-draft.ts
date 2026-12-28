import { addLocalDays, localDateString } from "../time/zoned";
import {
  buildDeadline,
  deadlineDate,
  defaultTimeFor,
  lastDayOfMonth,
  timeOfDeadline,
  type Ampm,
} from "../time/editor";
import { isLastDayRepeat } from "./occurrence";
import type { FieldDef, RecurringConfig } from "../rules/schemas";
import { DATE_SHORTCUTS } from "./constants";

// What a save changes: a field left out stays as it is, `null` clears it
export type ItemPatch = {
  title?: string;
  description?: string | null;
  deadline?: string | null;
  status?: string;
  recurring?: RecurringConfig | null;
  properties?: Record<string, unknown> | null;
  reminders?: number[] | null;
  urgent?: boolean;
  assigneeIds?: number[];
  clock?: string | null;
};

export type ClockTime = { hour: string; min: string; ampm: Ampm };

type Dated = { deadline: string; recurring: RecurringConfig | null };

// A set time is read from the deadline on the current clock; all day falls back to the remembered one
export function timeOf(deadline: string, zone: string, remembered: ClockTime): ClockTime {
  return deadline.includes("T") ? timeOfDeadline(deadline, zone) : remembered;
}

// A repeat on a day of the month goes along to the day that was picked
export function repeatFrom(
  recurring: RecurringConfig | null,
  before: string,
  picked: string
): RecurringConfig | null {
  if (!recurring?.anchorDay || isLastDayRepeat(recurring) || before === picked) return recurring;
  return { ...recurring, anchorDay: Number(picked.slice(8, 10)) };
}

export function pickDate(
  { deadline, recurring }: Dated,
  picked: string,
  time: ClockTime,
  zone: string,
  now: Date
): Dated & { time: ClockTime } {
  const date = picked && isLastDayRepeat(recurring) ? lastDayOfMonth(picked) : picked;
  const next = deadline ? time : defaultTimeFor(date, now, zone);
  return {
    deadline: buildDeadline(date, next.hour, next.min, next.ampm, zone),
    recurring: picked ? repeatFrom(recurring, deadlineDate(deadline, zone), picked) : null,
    time: next,
  };
}

export function pickTime(deadline: string, time: ClockTime, zone: string): string {
  const date = deadlineDate(deadline, zone);
  return date ? buildDeadline(date, time.hour, time.min, time.ampm, zone) : deadline;
}

export function pickRepeat(
  { deadline }: Dated,
  next: RecurringConfig | null,
  time: ClockTime,
  zone: string
): Dated {
  const date = deadlineDate(deadline, zone);
  return {
    recurring: next,
    deadline:
      date && isLastDayRepeat(next)
        ? buildDeadline(lastDayOfMonth(date), time.hour, time.min, time.ampm, zone)
        : deadline,
  };
}

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string" && !value.trim()) return true;
  return Array.isArray(value) && value.length === 0;
}

export function firstMissingRequired(
  fields: FieldDef[] | undefined,
  properties: Record<string, unknown> | undefined
): FieldDef | undefined {
  return fields?.find((f) => f.validation?.required && isEmpty(properties?.[f.key]));
}

export type InlineDraft = {
  title: string;
  description: string;
  deadline: string;
  recurring: RecurringConfig | null;
  status: string;
  reminders: number[] | null;
  urgent: boolean;
  assigneeIds: number[];
  properties: Record<string, unknown>;
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b);

// What changed since `saved`; an empty title is dropped, so closing on one keeps the old title
export function inlinePatch(
  saved: InlineDraft,
  draft: InlineDraft,
  clock: string | null
): ItemPatch {
  const patch: ItemPatch = {};
  const title = draft.title.trim();
  if (title && title !== saved.title) patch.title = title;
  const description = draft.description.trim();
  if (description !== saved.description.trim()) patch.description = description || null;
  if (draft.deadline !== saved.deadline) {
    patch.deadline = draft.deadline || null;
    patch.clock = clock;
  }
  if (!same(draft.recurring, saved.recurring)) patch.recurring = draft.recurring;
  if (draft.status !== saved.status) patch.status = draft.status;
  if (!same(draft.reminders, saved.reminders)) patch.reminders = draft.reminders;
  if (draft.urgent !== saved.urgent) patch.urgent = draft.urgent;
  if (!same(sorted(draft.assigneeIds), sorted(saved.assigneeIds))) {
    patch.assigneeIds = draft.assigneeIds;
  }
  if (!same(draft.properties, saved.properties)) {
    patch.properties = Object.keys(draft.properties).length > 0 ? draft.properties : null;
  }
  return patch;
}

export function dateShortcuts(now: Date, zone: string): { label: string; value: string }[] {
  return DATE_SHORTCUTS.map(({ label, days }) => ({
    label,
    value: localDateString(addLocalDays(now, days, zone), zone),
  }));
}
