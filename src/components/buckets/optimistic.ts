import { browserTimezone } from "@heycapy/core/time/editor";
import { resolveDeadline } from "@heycapy/core/items/deadline";
import type { ItemPatch } from "@heycapy/core/items/edit-draft";
import type { ListItem } from "@/lib/reminders/status";

// The item as the list shows it once a save lands, until the server's copy replaces it
export function withPatch(item: ListItem, patch: ItemPatch): ListItem {
  const next = { ...item };
  if (patch.title !== undefined) next.title = patch.title;
  if (patch.description !== undefined) next.description = patch.description;
  if (patch.deadline !== undefined) {
    const saved = item.deadline
      ? { deadline: item.deadline, deadlineTimezone: item.deadlineTimezone }
      : undefined;
    const due = resolveDeadline(patch.deadline, patch.clock ?? browserTimezone(), saved);
    next.deadline = due.deadline;
    next.deadlineTimezone = due.deadlineTimezone;
  }
  if (patch.recurring !== undefined) {
    next.recurring = patch.recurring?.enabled ? JSON.stringify(patch.recurring) : null;
  }
  if (patch.status !== undefined) next.status = patch.status;
  if (patch.reminders !== undefined) next.reminderOffsets = patch.reminders;
  if (patch.urgent !== undefined) next.urgent = patch.urgent;
  if (patch.assigneeIds !== undefined) next.assigneeIds = patch.assigneeIds;
  if (patch.properties !== undefined) {
    next.properties = patch.properties ? JSON.stringify(patch.properties) : null;
  }
  return next;
}
