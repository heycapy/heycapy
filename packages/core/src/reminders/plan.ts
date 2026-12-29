import { listBuckets, type SyncedBucket } from "../buckets/list";
import { dueLabel } from "../items/due-label";
import { listBucketItems, type SyncedItem } from "../items/list";
import { isClosedStatus } from "../items/status";
import { parseNotificationRules, parseOverdueRules } from "../rules/parse";
import type { QueueEntry, StoredRecord } from "../sync/types";
import type { WireReminderSettings } from "../sync/wire";
import { UNSET_TIMEZONE } from "../timezones";
import { itemDeadline } from "../time/editor";
import { addLocalDays } from "../time/zoned";
import {
  askedReminder,
  nextDeadlineReminder,
  nextOverdueAlert,
  reminderBase,
  reminderTimes,
  type ReminderInputs,
} from "./schedule";

const DAY_MS = 86_400_000;

export type PlannedReminder = {
  // The same reminder has the same id in every plan
  id: string;
  itemId: string;
  bucketId: number;
  at: Date;
  title: string;
  body: string;
};

type PlanInput = {
  records: StoredRecord[];
  queue: QueueEntry[];
  userId: number;
  settings: WireReminderSettings | undefined;
  deviceZone: string;
  now: Date;
  limit: number;
};

type Kind = "reminder" | "overdue";
type Source = {
  times: Iterator<Date>;
  next: Date;
  kind: Kind;
  item: SyncedItem;
  bucket: SyncedBucket;
};

// The next `limit` reminders this person's device has to show by itself, earliest first. The times
// come from the rules the server sends by, carried on as if each one goes out when it is due
export function planReminders(input: PlanInput): PlannedReminder[] {
  const { now, limit } = input;
  const sources: Source[] = [];
  const add = (source: Omit<Source, "next">) => {
    const { value, done } = source.times.next();
    if (!done) sources.push({ ...source, next: value });
  };
  for (const { item, bucket, inputs } of openItems(input)) {
    add({ times: deadlineReminders(inputs, now), kind: "reminder", item, bucket });
    add({ times: overdueAlerts(inputs, now), kind: "overdue", item, bucket });
  }

  // Only as many times are worked out as are used: a daily repeat never ends
  const plan: PlannedReminder[] = [];
  while (plan.length < limit && sources.length > 0) {
    const first = sources.reduce((a, b) => (b.next < a.next ? b : a));
    plan.push(planned(first));
    const { value, done } = first.times.next();
    if (done) sources.splice(sources.indexOf(first), 1);
    else first.next = value;
  }
  return plan;
}

// When this person's urgent items ring, earliest first: at the item's own time, whatever its
// reminders and quiet hours say. A reminder for that same moment has the same id
export function planAlarms(input: PlanInput): PlannedReminder[] {
  return urgentItems(input)
    .filter(({ next }) => next > input.now)
    .map(planned)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, input.limit);
}

// The urgent items whose alarm has rung and that are still open: those may ring on or be snoozed
export function rungItems(input: Omit<PlanInput, "limit">): Set<string> {
  return new Set(
    urgentItems(input)
      .filter(({ next }) => next <= input.now)
      .map(({ item }) => item.id)
  );
}

function urgentItems(input: Omit<PlanInput, "limit">): Omit<Source, "times">[] {
  const urgent: Omit<Source, "times">[] = [];
  for (const { item, bucket, inputs } of openItems(input)) {
    if (!item.urgent || !inputs.deadline) continue;
    const { deadline, rules, timezone, deadlineTimezone } = inputs;
    const next = reminderBase(deadline, rules.notifyAt, timezone, deadlineTimezone);
    urgent.push({ next, kind: "reminder", item, bucket });
  }
  return urgent;
}

function* openItems({
  records,
  queue,
  userId,
  settings,
  deviceZone,
  now,
}: Omit<PlanInput, "limit">) {
  const queued = { queue, userId, zone: deviceZone, now };
  for (const bucket of listBuckets(records, userId)) {
    for (const item of listBucketItems(records, bucket.id, "deadline", queued)) {
      if (!item.deadline || isClosedStatus(item.status) || !item.assigneeIds.includes(userId)) {
        continue;
      }
      yield { item, bucket, inputs: inputsFor(item, bucket, settings, deviceZone) };
    }
  }
}

export function inputsFor(
  item: Pick<
    SyncedItem,
    | "deadline"
    | "deadlineTimezone"
    | "status"
    | "remindNotBefore"
    | "notifiedAt"
    | "overdueNotifiedAt"
    | "reminderOffsets"
  >,
  bucket: SyncedBucket,
  settings: WireReminderSettings | undefined,
  deviceZone: string
): ReminderInputs {
  const timezone =
    settings && settings.timezone !== UNSET_TIMEZONE ? settings.timezone : deviceZone;
  const overdue = parseOverdueRules(bucket.fieldSchema);
  return {
    deadline: item.deadline,
    deadlineTimezone: item.deadlineTimezone ?? timezone,
    status: item.status,
    deletedAt: null,
    bucketLive: true,
    remindNotBefore: item.remindNotBefore,
    notifiedAt: item.notifiedAt,
    overdueNotifiedAt: item.overdueNotifiedAt,
    reminderOffsets: item.reminderOffsets,
    rules: parseNotificationRules(bucket.notificationsRules),
    // The device is a channel of its own, whichever others the person picked for the bucket
    channels: { medium: ["push"], webhooks: [] },
    sharedWebhooks: [],
    notifyWhenOverdue: overdue.notifyWhenOverdue,
    overdueRepeatHours: overdue.overdueRepeatHours,
    overdueFirstAlertMins: overdue.overdueFirstAlertMins,
    timezone,
    userQuietHours: settings?.quietHours ?? null,
  };
}

function* deadlineReminders(i: ReminderInputs, now: Date): Generator<Date, undefined> {
  if (!i.deadline) return;
  const base = reminderBase(i.deadline, i.rules.notifyAt, i.timezone, i.deadlineTimezone);
  const lastOffset = reminderTimes(base, i.reminderOffsets ?? i.rules.defaultReminders).at(-1);
  if (!lastOffset) return;

  let sent = i.notifiedAt;
  while (!sent || sent < lastOffset || askedReminder({ ...i, notifiedAt: sent })) {
    const at = nextDeadlineReminder({ ...i, notifiedAt: sent });
    if (!at) return;
    if (at > now) yield at;
    sent = at;
  }
  if (i.rules.repeat !== "daily") return;
  const from = sent;
  yield* repeats(from, DAY_MS, i.remindNotBefore, now, (step) =>
    nextDeadlineReminder({ ...i, notifiedAt: addLocalDays(from, step - 1, i.timezone) })
  );
}

function* overdueAlerts(i: ReminderInputs, now: Date): Generator<Date, undefined> {
  let sent = i.overdueNotifiedAt;
  if (!sent) {
    sent = nextOverdueAlert(i);
    if (!sent) return;
    if (sent > now) yield sent;
  }
  if (!i.overdueRepeatHours) return;
  const from = sent.getTime();
  const every = i.overdueRepeatHours * 3_600_000;
  yield* repeats(sent, every, i.remindNotBefore, now, (step) =>
    nextOverdueAlert({ ...i, overdueNotifiedAt: new Date(from + (step - 1) * every) })
  );
}

// Every step is counted from the same start, so plans made at different moments agree. It begins two
// days back, as quiet hours can move an earlier step past now
function* repeats(
  from: Date,
  every: number,
  notBefore: Date | null,
  now: Date,
  timeOf: (step: number) => Date | null
): Generator<Date, undefined> {
  const start = Math.max(now.getTime(), notBefore?.getTime() ?? 0) - 2 * DAY_MS;
  let last = Math.max(from.getTime(), now.getTime());
  for (let step = Math.max(1, Math.floor((start - from.getTime()) / every)); ; step++) {
    const at = timeOf(step);
    if (!at) return;
    // Several steps held back by the same quiet hours go out as one
    if (at.getTime() <= last) continue;
    last = at.getTime();
    yield at;
  }
}

function planned({ next: at, kind, item, bucket }: Omit<Source, "times">): PlannedReminder {
  return {
    id: `${kind}:${item.id}:${at.getTime()}`,
    itemId: item.id,
    bucketId: bucket.id,
    at,
    title: item.title,
    body: `${bucket.name} · ${dueText(item, at)}`,
  };
}

// Read when the reminder goes out, so "today" is that day
function dueText(item: SyncedItem, at: Date): string {
  if (!item.deadline) return "";
  const due = itemDeadline(item.deadline, item.deadlineTimezone);
  const { tone, state, full } = dueLabel(due, item.status, at);
  if (tone === "late") return `overdue, was due ${full}`;
  if (tone === "today" && due.allDay) return "due today";
  return `due ${state}, ${full}`;
}
