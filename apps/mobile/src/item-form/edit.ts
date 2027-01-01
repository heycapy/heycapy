import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { inlinePatch, type InlineDraft, type ItemPatch } from "@heycapy/core/items/edit-draft";
import type { SyncedItem } from "@heycapy/core/items/list";
import { parseRecurring, withAnchor } from "@heycapy/core/items/occurrence";
import { propertiesError } from "@heycapy/core/items/properties";
import { deadlineDate, deadlineValue } from "@heycapy/core/time/editor";
import { localDateToDate } from "@heycapy/core/time/zoned";
import { TITLE_MISSING } from "./constants";
import { filledIn, type Draft } from "./draft";
import { assignedIds, clockFor, otherClock, type Person } from "./people";

export function draftOf(item: SyncedItem, people: Person[]): Draft {
  const recurring = parseRecurring(item.recurring);
  return {
    title: item.title,
    notes: item.description ?? "",
    due: item.deadline ? deadlineValue(item.deadline, item.deadlineTimezone) : "",
    // Only a new item takes its date from the title
    duePicked: true,
    dueBefore: null,
    recurring: recurring?.enabled ? recurring : null,
    usualRepeat: null,
    repeatPicked: true,
    repeatTyped: false,
    reminders: item.reminderOffsets,
    urgent: item.urgent,
    urgentTime: null,
    assigned: people.every((p) => item.assigneeIds.includes(p.userId)) ? null : item.assigneeIds,
    properties: item.properties ? (JSON.parse(item.properties) as Record<string, unknown>) : {},
  };
}

const comparable = (draft: Draft, people: Person[], status: string): InlineDraft => ({
  title: draft.title,
  description: draft.notes,
  deadline: draft.due,
  recurring: draft.recurring,
  status,
  reminders: draft.reminders,
  urgent: draft.urgent,
  assigneeIds: assignedIds(people, draft.assigned),
  properties: filledIn(draft.properties),
});

// Only what was changed here, so what someone else changed meanwhile stays
export function editPatch(item: SyncedItem, draft: Draft, people: Person[]): ItemPatch {
  const patch = inlinePatch(
    comparable(draftOf(item, people), people, item.status),
    comparable(draft, people, item.status),
    otherClock(people, draft.assigned)
  );
  if (!patch.recurring || !draft.due) return patch;
  // Without a day the server keeps the one the repeat had before
  const zone = clockFor(people, draft.assigned);
  const due = localDateToDate(deadlineDate(draft.due, zone), zone);
  return { ...patch, recurring: withAnchor(patch.recurring, due, zone) };
}

// Fields are only checked when they changed, as on the server: one made required later must not
// stop a new title
export function editError(bucket: SyncedBucket, draft: Draft, patch: ItemPatch): string | null {
  if (!draft.title.trim()) return TITLE_MISSING;
  return patch.properties === undefined
    ? null
    : propertiesError(bucket.fieldSchema, patch.properties);
}
