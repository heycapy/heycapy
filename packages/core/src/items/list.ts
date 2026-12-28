import { placedAfter } from "./place";
import { remindAgainAt } from "../reminders/schedule";
import type { ItemsRules } from "../rules/schemas";
import type { NewMutation, QueueEntry, StoredRecord } from "../sync/types";
import type { PullRecord } from "../sync/wire";
import { ITEM_STATUS } from "./constants";
import { resolveDeadline } from "./deadline";
import { movedDue, patchedDeadline, patchedRecurring } from "./patch-rules";

type ItemData = Extract<PullRecord, { entity: "item" }>["data"];
type ReminderData = Extract<PullRecord, { entity: "item_reminder" }>["data"];

const date = (value: string | null) => (value === null ? null : new Date(value));

function reviveItem(d: ItemData) {
  return {
    ...d,
    urgent: d.urgent ?? false,
    deadline: date(d.deadline),
    scheduledAt: date(d.scheduledAt),
    notifiedAt: date(d.notifiedAt),
    overdueNotifiedAt: date(d.overdueNotifiedAt),
    remindNotBefore: date(d.remindNotBefore),
    completedAt: date(d.completedAt),
    deletedAt: date(d.deletedAt),
    createdAt: new Date(d.createdAt),
    updatedAt: new Date(d.updatedAt),
  };
}

// An item as the person sees it: their own reminder times, none when they aren't reminded about it
function asViewer(item: ReturnType<typeof reviveItem>, mine: ReminderData | undefined) {
  return {
    ...item,
    nextReminderAt: date(mine?.nextReminderAt ?? null),
    nextOverdueAt: date(mine?.nextOverdueAt ?? null),
    ...(mine && {
      notifiedAt: date(mine.notifiedAt),
      overdueNotifiedAt: date(mine.overdueNotifiedAt),
    }),
  };
}

export type SyncedItem = ReturnType<typeof asViewer>;

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const time = (d: Date | null) => d?.getTime() ?? null;

// The same orders the server lists a bucket in
const ORDERS: Record<
  NonNullable<ItemsRules["sortBy"]>,
  (a: SyncedItem, b: SyncedItem) => number
> = {
  manual: (a, b) =>
    a.sortOrder - b.sortOrder ||
    a.createdAt.getTime() - b.createdAt.getTime() ||
    compareText(a.id, b.id),
  created_at: (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || compareText(a.id, b.id),
  deadline: (a, b) => {
    const [x, y] = [time(a.deadline), time(b.deadline)];
    if (x === null && y !== null) return 1;
    if (x !== null && y === null) return -1;
    return (
      (x ?? 0) - (y ?? 0) ||
      a.createdAt.getTime() - b.createdAt.getTime() ||
      compareText(a.id, b.id)
    );
  },
};

// What the person asked for and the server has not confirmed: shown on top of the synced rows, so
// a pull can never put an older copy over an unsent edit, and a refused one just stops showing
export type QueuedChanges = { queue: QueueEntry[]; userId: number; zone: string; now: Date };

type Create = Extract<NewMutation, { type: "item.create" }>;

function provisional(
  m: Create,
  bucketId: number,
  sortOrder: number,
  memberIds: number[],
  q: QueuedChanges
): SyncedItem {
  const { deadline, deadlineTimezone } = patchedDeadline(
    { deadline: null, deadlineTimezone: null, scheduledAt: null },
    m.deadline,
    m.clock ?? q.zone,
    m.recurring ?? null
  );
  const completed = m.status === ITEM_STATUS.completed;
  return {
    id: m.id,
    bucketId,
    userId: q.userId,
    title: m.title.trim(),
    description: m.description?.trim() || null,
    deadline,
    deadlineTimezone,
    scheduledAt: null,
    status: m.status ?? ITEM_STATUS.active,
    properties: m.properties ? JSON.stringify(m.properties) : null,
    externalId: null,
    externalUrl: null,
    reminderOffsets: m.reminders ?? null,
    urgent: m.urgent ?? false,
    notifiedAt: null,
    overdueNotifiedAt: null,
    remindNotBefore: null,
    sortOrder,
    recurring: m.recurring?.enabled ? JSON.stringify(m.recurring) : null,
    source: "manual",
    completedAt: completed ? q.now : null,
    completedBy: completed ? q.userId : null,
    deletedAt: null,
    deletedBy: null,
    createdAt: q.now,
    updatedAt: q.now,
    rev: 0,
    assigneeIds: m.assigneeIds ?? memberIds,
    nextReminderAt: null,
    nextOverdueAt: null,
  };
}

// A new date is reminded about from the start
const remindersFor = (item: SyncedItem, deadline: Date | null) =>
  deadline?.getTime() !== item.deadline?.getTime() && {
    notifiedAt: null,
    overdueNotifiedAt: null,
    remindNotBefore: null,
  };

function patched(
  item: SyncedItem,
  patch: Extract<NewMutation, { type: "item.patch" }>["patch"],
  q: QueuedChanges
): SyncedItem {
  const recurring = patchedRecurring(patch.recurring, item.recurring);
  const due =
    patch.deadline !== undefined
      ? patchedDeadline(item, patch.deadline, patch.clock ?? q.zone, recurring)
      : null;
  const wasCompleted = item.status === ITEM_STATUS.completed;
  const nowCompleted = patch.status === ITEM_STATUS.completed;
  const title = patch.title?.trim();
  return {
    ...item,
    ...(title && { title }),
    ...(patch.description !== undefined && { description: patch.description?.trim() || null }),
    ...(due && {
      deadline: due.deadline,
      deadlineTimezone: due.deadlineTimezone,
      ...(!due.keepsMovedDate && { scheduledAt: null }),
      ...remindersFor(item, due.deadline),
    }),
    ...(patch.status !== undefined && { status: patch.status }),
    ...(patch.status !== undefined &&
      nowCompleted !== wasCompleted && {
        completedAt: nowCompleted ? q.now : null,
        completedBy: nowCompleted ? q.userId : null,
      }),
    ...(patch.recurring !== undefined && {
      recurring: recurring ? JSON.stringify(recurring) : null,
    }),
    ...(patch.properties !== undefined && {
      properties: patch.properties ? JSON.stringify(patch.properties) : null,
    }),
    ...(patch.reminders !== undefined && { reminderOffsets: patch.reminders }),
    ...(patch.urgent !== undefined && { urgent: patch.urgent }),
    ...(patch.assigneeIds && { assigneeIds: patch.assigneeIds }),
    updatedAt: q.now,
  };
}

function moved(
  item: SyncedItem,
  { deadline: value, clock }: Extract<NewMutation, { type: "item.move" }>,
  q: QueuedChanges
): SyncedItem {
  const { deadline, deadlineTimezone } = resolveDeadline(value, clock, item);
  if (!deadline) return item;
  const due = movedDue(item, { deadline, deadlineTimezone }, q.zone);
  return { ...item, ...due, ...remindersFor(item, due.deadline), updatedAt: q.now };
}

const reminded = (item: SyncedItem, at: string | null, q: QueuedChanges): SyncedItem => ({
  ...item,
  ...(at === null
    ? { remindNotBefore: null }
    : remindAgainAt(item.notifiedAt, new Date(at), q.now)),
  updatedAt: q.now,
});

function withQueuedChanges(
  list: SyncedItem[],
  bucketId: number,
  memberIds: number[],
  q: QueuedChanges
): SyncedItem[] {
  const byId = new Map(list.map((i) => [i.id, i]));
  for (const { mutation } of q.queue) {
    if (mutation.type === "item.create") {
      // Already here when the server applied it and the answer is still on its way
      if (mutation.bucketId !== bucketId || byId.has(mutation.id)) continue;
      const sortOrder = Math.max(-1, ...[...byId.values()].map((i) => i.sortOrder)) + 1;
      byId.set(mutation.id, provisional(mutation, bucketId, sortOrder, memberIds, q));
    } else if (mutation.type === "item.patch") {
      const item = byId.get(mutation.id);
      if (item) byId.set(mutation.id, patched(item, mutation.patch, q));
    } else if (mutation.type === "item.remind") {
      const item = byId.get(mutation.id);
      if (item) byId.set(mutation.id, reminded(item, mutation.at, q));
    } else if (mutation.type === "item.move") {
      const item = byId.get(mutation.id);
      if (item) byId.set(mutation.id, moved(item, mutation, q));
    } else if (mutation.type === "item.place") {
      const ids = [...byId.values()].sort(ORDERS.manual).map((i) => i.id);
      placedAfter(ids, mutation.id, mutation.after).forEach((id, sortOrder) => {
        const item = byId.get(id);
        if (item) byId.set(id, { ...item, sortOrder });
      });
    } else byId.delete(mutation.id);
  }
  return [...byId.values()];
}

export function listBucketItems(
  records: StoredRecord[],
  bucketId: number,
  sortBy: NonNullable<ItemsRules["sortBy"]>,
  queued?: QueuedChanges
): SyncedItem[] {
  const members = new Set<number>();
  const reminders = new Map<string, ReminderData>();
  for (const r of records) {
    if (r.entity === "bucket_member" && r.data.bucketId === bucketId) members.add(r.data.userId);
    if (r.entity === "item_reminder") reminders.set(r.id, r.data);
  }
  const listed: SyncedItem[] = [];
  for (const r of records) {
    if (r.entity !== "item" || r.data.bucketId !== bucketId || r.data.deletedAt !== null) continue;
    listed.push({
      ...asViewer(reviveItem(r.data), reminders.get(r.id)),
      // The item's own list is the server's view when it was read, a member may have left since
      assigneeIds: r.data.assigneeIds.filter((id) => members.has(id)),
    });
  }
  const shown = queued ? withQueuedChanges(listed, bucketId, [...members], queued) : listed;
  return shown.sort(ORDERS[sortBy]);
}
