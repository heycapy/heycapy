import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { defaultDeadline } from "@heycapy/core/items/default-deadline";
import { pickRepeat, repeatFrom } from "@heycapy/core/items/edit-draft";
import { propertiesError } from "@heycapy/core/items/properties";
import { onComingDate, usualRepeat } from "@heycapy/core/items/usual-repeat";
import { findTitleDate } from "@heycapy/core/items/title-date";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import type { FieldDef, RecurringConfig } from "@heycapy/core/rules/schemas";
import type { NewMutation } from "@heycapy/core/sync/types";
import { browserTimezone, deadlineDate, timeOfDeadline } from "@heycapy/core/time/editor";
import { localDateString } from "@heycapy/core/time/zoned";
import { TITLE_MISSING } from "./constants";
import { assignedIds, clockFor, otherClock, type Assigned, type Person } from "./people";
import { findTitleRepeat } from "./typed-repeat";
import type { Minutes, When } from "./when";

export type Draft = {
  title: string;
  notes: string;
  due: When;
  duePicked: boolean;
  // While the due date comes from the title: what it was before
  dueBefore: When | null;
  recurring: RecurringConfig | null;
  // The bucket's own, until one is picked or typed
  usualRepeat: RecurringConfig | null;
  repeatPicked: boolean;
  // While the repeat comes from the title
  repeatTyped: boolean;
  // null until picked: the bucket's own
  reminders: number[] | null;
  urgent: boolean;
  // The time urgent filled in by itself
  urgentTime: Minutes | null;
  assigned: Assigned;
  properties: Record<string, unknown>;
};

export const newDraft = (bucket: SyncedBucket, dueToday = false): Draft => ({
  title: "",
  notes: "",
  due:
    (!dueToday && defaultDeadline(parseItemsRules(bucket.itemsRules).defaultDeadlineOffsetDays)) ||
    localDateString(new Date(), browserTimezone()),
  duePicked: false,
  dueBefore: null,
  recurring: usualRepeat(bucket.itemsRules),
  usualRepeat: usualRepeat(bucket.itemsRules),
  repeatPicked: false,
  repeatTyped: false,
  reminders: null,
  urgent: false,
  urgentTime: null,
  assigned: null,
  properties: {},
});

type Dated = Pick<Draft, "due" | "recurring">;

// A repeat on the month's last day moves the date there
export function withRepeat(due: When, recurring: RecurringConfig | null, zone: string): Dated {
  const next = pickRepeat({ deadline: due, recurring }, recurring, timeOfDeadline(due, zone), zone);
  return { due: next.deadline, recurring: next.recurring };
}

// Without a date there is nothing to repeat
export const withDue = (draft: Dated, due: When, zone: string): Dated =>
  withRepeat(
    due,
    due
      ? repeatFrom(draft.recurring, deadlineDate(draft.due, zone), deadlineDate(due, zone))
      : null,
    zone
  );

const isBlank = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

export const filledIn = (properties: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(properties)
      .map(([key, value]) => [key, typeof value === "string" ? value.trim() : value] as const)
      .filter(([, value]) => !isBlank(value))
  );

// The keys of what an item can't be shown without, the other fields wait behind "more details"
export function neededFields(fields: FieldDef[], properties: Record<string, unknown>): string[] {
  const filled = filledIn(properties);
  return fields
    .filter(({ key, validation }) => key in filled || validation?.required)
    .map(({ key }) => key);
}

export const isUnwritten = ({ title, notes, properties }: Draft): boolean =>
  !title.trim() && !notes.trim() && Object.keys(filledIn(properties)).length === 0;

// The title without the words that set the date and the repeat
export function titleOf({ title, dueBefore, repeatTyped }: Draft): string {
  const repeat = repeatTyped ? findTitleRepeat(title) : null;
  if (dueBefore === null) return (repeat?.title ?? title).trim();
  const date = findTitleDate(repeat?.dated ?? title);
  return (date?.title ?? repeat?.title ?? title).trim();
}

type Built = { ok: true; mutation: NewMutation } | { ok: false; error: string };

// The same checks the server makes, so a mistake shows while the form is still open
export function buildItem(
  bucket: SyncedBucket,
  draft: Draft,
  people: Person[],
  id: string,
  now = new Date()
): Built {
  const title = titleOf(draft);
  if (!title) return { ok: false, error: TITLE_MISSING };
  const filled = filledIn(draft.properties);
  const properties = Object.keys(filled).length > 0 ? filled : null;
  const error = propertiesError(bucket.fieldSchema, properties);
  if (error) return { ok: false, error };
  const { deadline, recurring } = onComingDate(
    { deadline: draft.due, recurring: draft.recurring },
    bucket.itemsRules,
    clockFor(people, draft.assigned),
    now
  );
  return {
    ok: true,
    mutation: {
      type: "item.create",
      id,
      bucketId: bucket.id,
      title,
      deadline: deadline || null,
      recurring: recurring ?? undefined,
      reminders: draft.reminders ?? undefined,
      // Left out when off, as older servers refuse it
      urgent: draft.urgent || undefined,
      assigneeIds: draft.assigned ? assignedIds(people, draft.assigned) : undefined,
      clock: otherClock(people, draft.assigned) ?? undefined,
      properties,
      description: draft.notes.trim() || undefined,
    },
  };
}

// NaN for text that isn't a number, so the check refuses it instead of saving part of it.
// Some keyboards only offer a comma as the decimal mark; "1,000" could mean two things
export function parseNumber(text: string): number | undefined {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  if (/,\d{3}$/.test(trimmed)) return NaN;
  return Number(trimmed.replace(",", "."));
}

export function fieldHint({ type, currency, validation }: FieldDef): string {
  const { required, min, max, minLength, maxLength } = validation ?? {};
  const range = (low: number | undefined, high: number | undefined, unit: string) => {
    if (low !== undefined && high !== undefined) return `${low} to ${high}${unit}`;
    if (low !== undefined) return `at least ${low}${unit}`;
    return high !== undefined ? `at most ${high}${unit}` : "";
  };
  const isNumber = type === "number" || type === "currency";
  const isText = type === "text" || type === "textarea";
  return [
    required && "required",
    type === "currency" && currency,
    isNumber && range(min, max, ""),
    isText && range(minLength, maxLength, " characters"),
  ]
    .filter(Boolean)
    .join(" · ");
}
