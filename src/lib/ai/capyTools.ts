import { WEEKDAY_SHORT_NAMES } from "@heycapy/core/time/constants";
import { parseItemId } from "@/lib/items/item-id";
import type { ItemId } from "@/types/ids";
import { recordSystemError } from "@/lib/system-errors";
import { publicAppUrl } from "@/lib/app-url";
import { errorMessage } from "@/lib/errors";
import {
  addLocalDays,
  isAllDay,
  localDateString,
  onViewerClock,
  parseLocalDateTime,
  toLocal,
} from "@heycapy/core/time/zoned";
import { dueOn, resolveDeadline, type Due } from "@heycapy/core/items/deadline";
import { revalidatePath } from "next/cache";
import { and, asc, desc, eq, gte, inArray, isNull, lte, or, sql, notInArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { createBucket, findBucketByName } from "@/lib/db/buckets";
import { initialReminderState, reminderResetForDeadline } from "@/lib/items/reminders";
import {
  lastNotifiedAt,
  refreshBucketReminders,
  refreshItemReminders,
  reminderContext,
} from "@/lib/reminders/refresh";
import { createNextOccurrence } from "@/lib/items/recurrence";
import { toggleItemCompleted } from "@/lib/items/complete";
import { onLastDayIfAnchored, parseRecurring } from "@heycapy/core/items/occurrence";
import { repeatFromArgs } from "./repeatArgs";
import { confirmDelete, nextTurnId } from "./deleteGuard";
import { encryptValue, generateWebhookKey } from "@/lib/crypto";
import { BUCKET_NAME_MAX_LENGTH, SETTABLE_ITEM_STATUSES } from "@/constants";
import { buckets, items, users, userSettings } from "@/lib/db/schema";
import { inLiveBucket } from "@/lib/buckets/live";
import { memberName } from "@/lib/buckets/member-name";
import { otherClock } from "@/lib/timezones/gap";
import { placeName } from "@/lib/timezones/place";
import { UNSET_TIMEZONE } from "@heycapy/core/timezones";
import { assignEveryone, assigneeIdsByItem, setItemAssignees } from "@/lib/items/assignees";
import { assigneeFromArgs, withMemberNames } from "./assigneeArgs";
import {
  findAccessibleBucket,
  findAccessibleItem,
  listLiveBuckets,
  memberBucketIds,
} from "@/lib/buckets/access";
import {
  ReminderOffsets,
  buildPropertyValidator,
  type BucketSchema,
  type FieldDef,
} from "@heycapy/core/rules/schemas";
import { parseFields } from "@heycapy/core/rules/parse";
import type { ToolCall } from "./types";

import { ITEM_AND_BUCKET_TOOLS } from "./capyToolDefs";
import {
  BUCKET_SETTINGS_TOOLS,
  bucketNotOwnedError,
  executeBucketSettingsTool,
} from "./bucketSettingsTools";
import { BUCKET_FIELD_TOOLS, executeBucketFieldTool, fieldsFromArgs } from "./bucketFieldTools";
import {
  CLOSED_ITEM_STATUSES,
  ITEM_STATUS,
  ITEM_DESCRIPTION_MAX_LENGTH,
} from "@heycapy/core/items/constants";

export const CAPY_TOOLS = [
  ...ITEM_AND_BUCKET_TOOLS,
  ...BUCKET_SETTINGS_TOOLS,
  ...BUCKET_FIELD_TOOLS,
];

export type UpcomingItem = {
  id: ItemId;
  title: string;
  bucket: string;
  deadlineRelative: string;
  deadline: Date;
  deadlineTimezone: string | null;
};

// Times as the user sees them in the app, e.g. "Thu 2026-10-29 21:00"
function localTime(date: Date, timezone: string): string {
  const l = toLocal(date, timezone);
  const weekday = WEEKDAY_SHORT_NAMES[new Date(Date.UTC(l.year, l.month - 1, l.day)).getUTCDay()];
  const clock = `${String(l.hour).padStart(2, "0")}:${String(l.minute).padStart(2, "0")}`;
  return `${weekday} ${localDateString(date, timezone)} ${clock}`;
}

// An all-day deadline has no time, and keeps its own date: "Fri 2026-10-30, all day"
export function localDeadline(
  date: Date,
  timezone: string,
  deadlineTimezone: string | null = timezone
): string {
  if (!isAllDay(date, deadlineTimezone ?? timezone)) return localTime(date, timezone);
  const day = onViewerClock(date, deadlineTimezone, timezone);
  return `${localTime(day, timezone).slice(0, -" 00:00".length)}, all day`;
}

function deadlineRelative(
  deadline: Date,
  deadlineTimezone: string | null,
  timezone: string
): string {
  const now = new Date();
  const allDay = isAllDay(deadline, deadlineTimezone ?? timezone);
  const todayStr = localDateString(now, timezone);
  const deadlineStr = localDateString(
    onViewerClock(deadline, deadlineTimezone, timezone),
    timezone
  );

  if (deadlineStr < todayStr) return "overdue";
  if (deadlineStr === todayStr) {
    return !allDay && deadline < now ? "overdue today" : "today";
  }

  const tomorrowStr = localDateString(addLocalDays(now, 1, timezone), timezone);
  if (deadlineStr === tomorrowStr) return "tomorrow";

  const diffDays = Math.round((deadline.getTime() - now.getTime()) / 86_400_000);
  if (diffDays <= 7) return `in ${diffDays} days`;
  if (diffDays <= 30) return `in ${Math.round(diffDays / 7)} weeks`;
  return `in ${Math.round(diffDays / 30)} months`;
}

function repeatError(error: string): string {
  return JSON.stringify({ ok: false, error });
}

// null follows the bucket's default
function parseReminderOffsetsArg(
  value: unknown
): { ok: true; value: number[] | null } | { ok: false; error: string } {
  if (value === null || value === undefined) return { ok: true, value: null };
  const parsed = ReminderOffsets.safeParse(value);
  if (parsed.success) return { ok: true, value: parsed.data };
  return {
    ok: false,
    error: JSON.stringify({ ok: false, error: "Invalid reminders", issues: parsed.error.issues }),
  };
}

function invalidStatusError(status: string): string {
  return JSON.stringify({
    ok: false,
    error: `Unknown status "${status}". Use one of: ${SETTABLE_ITEM_STATUSES.join(", ")}`,
  });
}

// "Monthly cost (key monthly_cost, currency INR); Plan (key plan, select: basic | pro)"
export function describeFields(fields: FieldDef[]): string {
  return fields
    .map((f) => {
      const kind = f.options?.length
        ? `${f.type}: ${f.options.join(" | ")}`
        : f.currency
          ? `${f.type} ${f.currency}`
          : f.type;
      // Required is left out on purpose: marked required, the model makes up a value instead of asking
      const rules = [
        f.validation?.min !== undefined && `min ${f.validation.min}`,
        f.validation?.max !== undefined && `max ${f.validation.max}`,
        f.showInRow === false && "not shown in the row",
      ].filter(Boolean);
      return `${f.label} (key ${f.key}, ${[kind, ...rules].join(", ")})`;
    })
    .join("; ");
}

function isAmountField(field: FieldDef): boolean {
  return field.type === "number" || field.type === "currency";
}

const NOT_IN_TITLE = " Fix the value and try again, never put it in the item's title instead.";

function propertiesError(error: string, issues?: unknown): string {
  return JSON.stringify({ ok: false, error: error + NOT_IN_TITLE, ...(issues ? { issues } : {}) });
}

function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return !value.trim();
  return Array.isArray(value) && value.length === 0;
}

// Checked against the bucket's fields, a bucket without a field schema keeps any values.
// Only the keys capy sent must be fields: saved ones may be left from a field since removed
function validateProperties(
  fieldSchema: unknown,
  properties: Record<string, unknown>,
  sent: Record<string, unknown> = properties
): { ok: true; json: string | null } | { ok: false; error: string } {
  if (!fieldSchema) return { ok: true, json: JSON.stringify(properties) };
  const fields = parseFields(fieldSchema);

  const known = new Set(fields.map((f) => f.key));
  const unknown = Object.keys(sent).filter((key) => !known.has(key));
  if (unknown.length > 0) {
    const named = unknown.map((key) => `"${key}"`).join(", ");
    return {
      ok: false,
      error:
        fields.length > 0
          ? propertiesError(
              `This bucket has no field ${named}, nothing was saved. Its fields: ${describeFields(fields)}. Use those keys.`
            )
          : JSON.stringify({
              ok: false,
              error: "This bucket has no custom fields, nothing was saved.",
            }),
    };
  }
  if (fields.length === 0) return { ok: true, json: null };

  const validated = buildPropertyValidator(fields).safeParse(properties);
  if (!validated.success) {
    const problems = validated.error.issues.map((issue) => {
      const field = fields.find((f) => f.key === issue.path[0]);
      if (!field) return issue.message;
      if (isAmountField(field) && issue.code === "invalid_type") {
        return `${field.label} (key ${field.key}) needs a number without a currency sign, like 499`;
      }
      return `${field.label} (key ${field.key}): ${issue.message}`;
    });
    return {
      ok: false,
      error: propertiesError(
        `Invalid properties, nothing was saved: ${problems.join("; ")}`,
        validated.error.issues
      ),
    };
  }
  return { ok: true, json: JSON.stringify(validated.data) };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

const ITEM_DETAIL_COLUMNS = {
  id: items.id,
  title: items.title,
  description: items.description,
  status: items.status,
  bucketId: items.bucketId,
  deadline: items.deadline,
  deadlineTimezone: items.deadlineTimezone,
  reminderOffsets: items.reminderOffsets,
  urgent: items.urgent,
  recurring: items.recurring,
  properties: items.properties,
  completedAt: items.completedAt,
  createdAt: items.createdAt,
};

type Assignee = { userId: number; username: string | null; timezone: string };

async function assigneesByItem(itemIds: ItemId[]): Promise<Map<ItemId, Assignee[]>> {
  const ids = assigneeIdsByItem(db, itemIds);
  const userIds = [...new Set([...ids.values()].flat())];
  const result = new Map<ItemId, Assignee[]>();
  if (userIds.length === 0) return result;
  const people = await db
    .select({ userId: users.id, username: users.username, timezone: userSettings.timezone })
    .from(users)
    .leftJoin(userSettings, eq(userSettings.userId, users.id))
    .where(inArray(users.id, userIds));
  for (const [itemId, list] of ids) {
    result.set(
      itemId,
      list.flatMap((id) => {
        const person = people.find((p) => p.userId === id);
        return person ? [{ ...person, timezone: person.timezone ?? UNSET_TIMEZONE }] : [];
      })
    );
  }
  return result;
}

type ItemDetailRow = {
  id: ItemId;
  title: string;
  description: string | null;
  status: string;
  bucketId: number;
  deadline: Date | null;
  deadlineTimezone: string | null;
  reminderOffsets: number[] | null;
  urgent: boolean;
  recurring: string | null;
  properties: string | null;
  completedAt: Date | null;
  createdAt: Date;
};

// The deadline on the clock of whoever it's assigned to (when it's one person), else the one it was
// set on, like the app's rows
function deadlineOtherClock(
  row: ItemDetailRow,
  assignees: Assignee[],
  userId: number,
  timezone: string
): string | null {
  if (!row.deadline || !row.deadlineTimezone || isAllDay(row.deadline, row.deadlineTimezone)) {
    return null;
  }
  const [only] = assignees.length === 1 ? assignees : [];
  const assignee = only && {
    name: memberName({ username: only.username }),
    timezone: only.timezone,
    isYou: only.userId === userId,
  };
  const setOn = {
    timezone: row.deadlineTimezone,
    place: placeName(row.deadlineTimezone) ?? UNSET_TIMEZONE,
  };
  return otherClock(row.deadline, timezone, assignee, setOn, localTime);
}

// The same link reminders and webhooks send, it opens the bucket with the item highlighted
// Left out without an address: a null link gets written as [name](null)
function itemLink(row: ItemDetailRow): { link?: string } {
  const base = publicAppUrl();
  return base ? { link: `${base}/?bucket=${row.bucketId}#item-${row.id}` } : {};
}

// Everything the item form shows, so each tool that returns items answers the same questions
function itemDetails(row: ItemDetailRow, assignees: Assignee[], userId: number, timezone: string) {
  return {
    id: row.id,
    title: row.title,
    notes: row.description,
    status: row.status,
    bucketId: row.bucketId,
    deadline: row.deadline ? localDeadline(row.deadline, timezone, row.deadlineTimezone) : null,
    deadlineRelative: row.deadline
      ? deadlineRelative(row.deadline, row.deadlineTimezone, timezone)
      : null,
    deadlineOtherClock: deadlineOtherClock(row, assignees, userId, timezone),
    assignedTo: assignees.map((a) =>
      a.userId === userId ? "the user" : memberName({ username: a.username })
    ),
    reminderOffsets: row.reminderOffsets,
    urgent: row.urgent,
    recurring: parseRecurring(row.recurring),
    properties: row.properties ? (JSON.parse(row.properties) as unknown) : null,
    completedAt: row.completedAt ? localTime(row.completedAt, timezone) : null,
    createdAt: localTime(row.createdAt, timezone),
    ...itemLink(row),
  };
}

// Models sometimes invent "today" (e.g. from their training data), a past day is almost always that
function pastDayError(
  deadline: Date | null,
  args: Record<string, unknown>,
  timezone: string
): string | null {
  if (!deadline || args.allow_past === true) return null;
  const now = new Date();
  if (localDateString(deadline, timezone) >= localDateString(now, timezone)) return null;
  return JSON.stringify({
    ok: false,
    error:
      `${localDeadline(deadline, timezone)} is before today (now: ${localTime(now, timezone)}). ` +
      "Pick a date from today on, or pass allow_past: true if the user really means that past date.",
  });
}

function selectItemDetails() {
  return db.select(ITEM_DETAIL_COLUMNS).from(items);
}

async function savedItem(itemId: ItemId, userId: number, timezone: string) {
  const [row] = await selectItemDetails().where(eq(items.id, itemId));
  if (!row) return null;
  return itemDetails(row, (await assigneesByItem([row.id])).get(row.id) ?? [], userId, timezone);
}

const activeOnly = or(eq(items.status, ITEM_STATUS.active), isNull(items.status));
const notCompleted = notInArray(items.status, CLOSED_ITEM_STATUSES as string[]);

export async function executeToolCall(
  call: ToolCall,
  userId: number,
  timezone = "UTC",
  turnId = nextTurnId()
): Promise<string> {
  try {
    return await executeToolCallInner(call, userId, timezone, turnId);
  } catch (err) {
    recordSystemError("ai-tools", `tool ${call.name} failed: ${errorMessage(err)}`, {
      userId,
      err,
      context: { tool: call.name, argumentNames: Object.keys(call.arguments ?? {}) },
    });
    return JSON.stringify({ ok: false, error: "Tool execution failed" });
  }
}

async function executeToolCallInner(
  call: ToolCall,
  userId: number,
  timezone: string,
  turnId: number
): Promise<string> {
  const args = call.arguments;

  const settingsResult = await executeBucketSettingsTool(call.name, args, userId);
  if (settingsResult !== null) return settingsResult;
  const fieldsResult = await executeBucketFieldTool(call.name, args, userId);
  if (fieldsResult !== null) return fieldsResult;

  switch (call.name) {
    case "list_buckets": {
      const result = await withMemberNames(userId, await listLiveBuckets(userId));
      return JSON.stringify(
        result.map(({ id, name, icon, isOwner, members }) => ({
          id,
          name,
          icon,
          owned: isOwner,
          ...(members && { shared: true, members }),
        }))
      );
    }

    case "create_bucket": {
      const name = String(args.name ?? "").trim();
      if (!name) return JSON.stringify({ ok: false, error: "Name is required" });
      if (name.length > BUCKET_NAME_MAX_LENGTH) {
        return JSON.stringify({
          ok: false,
          error: `Name must be at most ${BUCKET_NAME_MAX_LENGTH} characters`,
        });
      }

      const fields = args.fields === undefined ? null : fieldsFromArgs(args.fields);
      if (fields && !fields.ok) return JSON.stringify({ ok: false, error: fields.error });

      const duplicate = await findBucketByName(userId, name);
      if (duplicate)
        return JSON.stringify({
          ok: false,
          error: `A bucket named "${name}" already exists (id: ${duplicate.id}). Use that bucket instead of creating a new one.`,
        });

      const [maxRow] = await db
        .select({ max: sql<number>`COALESCE(MAX(${buckets.sortOrder}), -1)` })
        .from(buckets)
        .where(eq(buckets.userId, userId));

      const bucketId = await createBucket(
        {
          userId,
          name,
          icon: args.icon ? String(args.icon) : null,
          sortOrder: (maxRow?.max ?? -1) + 1,
          webhookKey: encryptValue(generateWebhookKey()),
          ...(fields?.ok &&
            fields.fields.length > 0 && {
              fieldSchema: JSON.stringify({ fields: fields.fields }) as unknown as BucketSchema,
            }),
        },
        {}
      );

      revalidatePath("/");
      return JSON.stringify({ ok: true, bucketId });
    }

    case "update_bucket": {
      const bucketId = Number(args.bucket_id);
      const bucket = await db.query.buckets.findFirst({
        where: (b, { eq: qeq, and: qand }) => qand(qeq(b.id, bucketId), qeq(b.userId, userId)),
      });
      if (!bucket) return bucketNotOwnedError(userId, bucketId);

      const updates: { updatedAt: Date; name?: string; icon?: string | null } = {
        updatedAt: new Date(),
      };
      if (args.name !== undefined) {
        const name = String(args.name).trim();
        if (!name) return JSON.stringify({ ok: false, error: "Name cannot be empty" });
        if (name.length > BUCKET_NAME_MAX_LENGTH) {
          return JSON.stringify({
            ok: false,
            error: `Name must be at most ${BUCKET_NAME_MAX_LENGTH} characters`,
          });
        }
        if (await findBucketByName(userId, name, bucketId)) {
          return JSON.stringify({ ok: false, error: `A bucket named "${name}" already exists.` });
        }
        updates.name = name;
      }
      if ("icon" in args) {
        updates.icon = args.icon ? String(args.icon) : null;
      }

      await db
        .update(buckets)
        .set(updates)
        .where(and(eq(buckets.id, bucketId), eq(buckets.userId, userId)));

      revalidatePath("/");
      return JSON.stringify({ ok: true });
    }

    case "delete_bucket": {
      const bucketId = Number(args.bucket_id);
      const bucket = await db.query.buckets.findFirst({
        where: (b, { eq: qeq, and: qand }) => qand(qeq(b.id, bucketId), qeq(b.userId, userId)),
      });
      if (!bucket) return bucketNotOwnedError(userId, bucketId);

      if (!confirmDelete(userId, `bucket:${bucketId}`, turnId)) {
        return JSON.stringify({
          ok: false,
          needsConfirmation: true,
          error: `Nothing deleted yet. Ask the user to confirm deleting "${bucket.name}". When they say yes, call delete_bucket again.`,
        });
      }

      await db
        .update(buckets)
        .set({ deletedAt: new Date() })
        .where(and(eq(buckets.id, bucketId), eq(buckets.userId, userId)));
      refreshBucketReminders(db, bucketId);

      revalidatePath("/");
      return JSON.stringify({ ok: true });
    }

    case "add_item": {
      const bucketId = Number(args.bucket_id);
      const title = String(args.title ?? "").trim();
      if (!title) return JSON.stringify({ ok: false, error: "Title is required" });
      const notes = typeof args.notes === "string" ? args.notes.trim() : "";
      if (notes.length > ITEM_DESCRIPTION_MAX_LENGTH) {
        return JSON.stringify({ ok: false, error: "Notes too long" });
      }

      const bucket = findAccessibleBucket(db, userId, bucketId);
      if (!bucket) return JSON.stringify({ ok: false, error: "Bucket not found" });

      const assigned = await assigneeFromArgs(args, userId, timezone, bucket, []);
      if (assigned.change.kind === "error") {
        return JSON.stringify({ ok: false, error: assigned.change.error });
      }
      const { clock } = assigned;

      const [maxRow] = await db
        .select({ max: sql<number>`COALESCE(MAX(${items.sortOrder}), -1)` })
        .from(items)
        .where(eq(items.bucketId, bucketId));

      const reminders = parseReminderOffsetsArg(args.reminder_offsets_mins);
      if (!reminders.ok) return reminders.error;

      const repeat = repeatFromArgs(args, null);
      if (repeat.kind === "error") return repeatError(repeat.error);
      const recurring = repeat.kind === "set" ? repeat.config : null;
      const parsedDeadline = args.deadline
        ? parseLocalDateTime(String(args.deadline), clock)
        : null;
      if (recurring && !parsedDeadline) return repeatError("A repeating item needs a deadline");
      const deadline = parsedDeadline && onLastDayIfAnchored(parsedDeadline, recurring, clock);
      const pastDay = pastDayError(deadline, args, clock);
      if (pastDay) return pastDay;

      const finalStatus = args.status ? String(args.status).trim() : ITEM_STATUS.active;
      if (!SETTABLE_ITEM_STATUSES.includes(finalStatus)) return invalidStatusError(finalStatus);

      const given = isPlainObject(args.properties) ? args.properties : {};
      const missing = parseFields(bucket.fieldSchema).filter(
        (f) => f.validation?.required && isEmptyValue(given[f.key])
      );
      if (missing.length > 0) {
        const names = missing.map((f) => `${f.label} (key ${f.key})`).join(", ");
        return propertiesError(
          `${names} ${missing.length > 1 ? "are" : "is"} required in this bucket, nothing was saved. ` +
            "If the user said it, add the item again with it in properties. Otherwise ask them for it and wait for their answer: never guess, estimate or make up a value."
        );
      }

      let propertiesJson: string | null = null;
      if (isPlainObject(args.properties)) {
        const validated = validateProperties(bucket.fieldSchema, args.properties);
        if (!validated.ok) return validated.error;
        propertiesJson = validated.json;
      }

      const [inserted] = await db
        .insert(items)
        .values({
          bucketId,
          userId,
          title,
          description: notes || null,
          status: finalStatus,
          completedAt: finalStatus === ITEM_STATUS.completed ? new Date() : null,
          completedBy: finalStatus === ITEM_STATUS.completed ? userId : null,
          ...dueOn(deadline, clock),
          ...initialReminderState(deadline, clock),
          reminderOffsets: reminders.value,
          urgent: args.urgent === true,
          recurring: recurring ? JSON.stringify(recurring) : null,
          properties: propertiesJson,
          source: "ai",
          sortOrder: (maxRow?.max ?? -1) + 1,
        })
        .returning({ id: items.id });
      if (inserted) {
        if (assigned.change.kind === "set") {
          setItemAssignees(db, inserted.id, assigned.change.assigneeIds);
        } else {
          assignEveryone(db, inserted.id, bucketId);
        }
        refreshItemReminders(db, [inserted.id]);
      }

      revalidatePath("/");
      return JSON.stringify({
        ok: true,
        itemId: inserted?.id,
        item: inserted ? await savedItem(inserted.id, userId, timezone) : null,
      });
    }

    case "update_item": {
      const itemId = parseItemId(args.item_id);
      const item = itemId && findAccessibleItem(db, userId, itemId);
      if (!itemId || !item) return JSON.stringify({ ok: false, error: "Item not found" });
      const bucket = await db.query.buckets.findFirst({
        where: (b, { eq: qeq }) => qeq(b.id, item.bucketId),
        columns: { id: true, name: true, fieldSchema: true },
      });
      if (!bucket) return JSON.stringify({ ok: false, error: "Item not found" });

      const assigned = await assigneeFromArgs(
        args,
        userId,
        timezone,
        bucket,
        assigneeIdsByItem(db, [itemId]).get(itemId) ?? []
      );
      if (assigned.change.kind === "error") {
        return JSON.stringify({ ok: false, error: assigned.change.error });
      }
      const { clock } = assigned;

      const updates: {
        updatedAt: Date;
        title?: string;
        description?: string | null;
        deadline?: Date | null;
        deadlineTimezone?: string | null;
        scheduledAt?: null;
        notifiedAt?: Date | null;
        overdueNotifiedAt?: Date | null;
        remindNotBefore?: Date | null;
        reminderOffsets?: number[] | null;
        urgent?: boolean;
        recurring?: string | null;
        status?: string;
        completedAt?: Date | null;
        completedBy?: number | null;
        properties?: string | null;
      } = { updatedAt: new Date() };

      if (args.title !== undefined) {
        const title = String(args.title).trim();
        if (!title) return JSON.stringify({ ok: false, error: "Title cannot be empty" });
        updates.title = title;
      }

      if (args.notes !== undefined) {
        const notes = args.notes === null ? "" : String(args.notes).trim();
        if (notes.length > ITEM_DESCRIPTION_MAX_LENGTH) {
          return JSON.stringify({ ok: false, error: "Notes too long" });
        }
        updates.description = notes || null;
      }

      const repeat = repeatFromArgs(args, parseRecurring(item.recurring));
      if (repeat.kind === "error") return repeatError(repeat.error);
      const recurring =
        repeat.kind === "none"
          ? parseRecurring(item.recurring)
          : repeat.kind === "set"
            ? repeat.config
            : null;
      if (repeat.kind !== "none") updates.recurring = recurring ? JSON.stringify(recurring) : null;
      if (repeat.kind === "clear") updates.scheduledAt = null;

      const asked: Due =
        "deadline" in args
          ? resolveDeadline(args.deadline ? String(args.deadline) : null, clock, item)
          : item;
      const askedDeadline = asked.deadline;
      const askedTimezone = asked.deadlineTimezone ?? clock;
      const touchesSchedule = "deadline" in args || repeat.kind === "set";
      if (touchesSchedule && recurring && !askedDeadline) {
        return repeatError("A repeating item needs a deadline");
      }
      const newDeadline =
        askedDeadline && touchesSchedule
          ? onLastDayIfAnchored(askedDeadline, recurring, askedTimezone)
          : askedDeadline;
      const pastDay = "deadline" in args ? pastDayError(newDeadline, args, clock) : null;
      if (pastDay) return pastDay;
      if ("deadline" in args || newDeadline?.getTime() !== item.deadline?.getTime()) {
        const next = dueOn(newDeadline, askedTimezone);
        Object.assign(updates, next);
        if (newDeadline?.getTime() !== item.deadline?.getTime()) updates.scheduledAt = null;
        Object.assign(
          updates,
          reminderResetForDeadline(
            { ...item, notifiedAt: lastNotifiedAt(db, item.id) },
            newDeadline,
            reminderContext(db, item.bucketId),
            new Date(),
            askedTimezone
          )
        );
      }
      if ("reminder_offsets_mins" in args) {
        const reminders = parseReminderOffsetsArg(args.reminder_offsets_mins);
        if (!reminders.ok) return reminders.error;
        updates.reminderOffsets = reminders.value;
      }
      if (typeof args.urgent === "boolean") updates.urgent = args.urgent;

      if (args.status !== undefined) {
        const statusName = String(args.status).trim();
        if (!SETTABLE_ITEM_STATUSES.includes(statusName)) return invalidStatusError(statusName);
        updates.status = statusName;
        if (statusName === ITEM_STATUS.completed && item.status !== ITEM_STATUS.completed) {
          updates.completedAt = new Date();
          updates.completedBy = userId;
        } else if (statusName !== ITEM_STATUS.completed && item.status === ITEM_STATUS.completed) {
          updates.completedAt = null;
          updates.completedBy = null;
        }
      }

      if (args.properties !== undefined) {
        const clearing = isPlainObject(args.properties) ? args.properties : null;
        const cleared = parseFields(bucket.fieldSchema).filter(
          (f) =>
            f.validation?.required &&
            (!clearing || (f.key in clearing && isEmptyValue(clearing[f.key])))
        );
        if (cleared.length > 0) {
          const names = cleared.map((f) => `${f.label} (key ${f.key})`).join(", ");
          return JSON.stringify({
            ok: false,
            error:
              `${names} ${cleared.length > 1 ? "are" : "is"} required in ${bucket.name}, so it can't be removed, nothing was saved. ` +
              "Tell the user, and that they can make it optional in the bucket's settings. Never set 0 or another placeholder instead.",
          });
        }
        if (args.properties === null) {
          updates.properties = null;
        } else if (isPlainObject(args.properties)) {
          const saved = item.properties
            ? (JSON.parse(item.properties) as Record<string, unknown>)
            : {};
          const validated = validateProperties(
            bucket.fieldSchema,
            { ...saved, ...args.properties },
            args.properties
          );
          if (!validated.ok) return validated.error;
          updates.properties = validated.json;
        }
      }

      await db.update(items).set(updates).where(eq(items.id, itemId));
      if (assigned.change.kind === "set") {
        setItemAssignees(db, itemId, assigned.change.assigneeIds);
      }
      refreshItemReminders(db, [itemId]);
      if (updates.status === ITEM_STATUS.completed) createNextOccurrence(db, itemId);

      revalidatePath("/");
      return JSON.stringify({ ok: true, item: await savedItem(itemId, userId, timezone) });
    }

    case "complete_item": {
      const itemId = parseItemId(args.item_id);
      const newStatus = itemId && toggleItemCompleted(db, userId, itemId);
      if (!newStatus) return JSON.stringify({ ok: false, error: "Item not found" });

      revalidatePath("/");
      return JSON.stringify({ ok: true, newStatus });
    }

    case "delete_item": {
      const itemId = parseItemId(args.item_id);
      const item = itemId && findAccessibleItem(db, userId, itemId);
      if (!itemId || !item) return JSON.stringify({ ok: false, error: "Item not found" });

      if (!confirmDelete(userId, `item:${itemId}`, turnId)) {
        return JSON.stringify({
          ok: false,
          needsConfirmation: true,
          error: `Nothing deleted yet. Ask the user to confirm deleting "${item.title}". When they say yes, call delete_item again.`,
        });
      }

      await db
        .update(items)
        .set({ deletedAt: new Date(), deletedBy: userId })
        .where(eq(items.id, itemId));
      refreshItemReminders(db, [itemId]);

      revalidatePath("/");
      return JSON.stringify({ ok: true });
    }

    case "move_item": {
      const itemId = parseItemId(args.item_id);
      const destBucketId = Number(args.bucket_id);

      const item = itemId ? findAccessibleItem(db, userId, itemId) : undefined;
      const destBucket = findAccessibleBucket(db, userId, destBucketId);
      if (!itemId || !item) return JSON.stringify({ ok: false, error: "Item not found" });
      if (!destBucket) return JSON.stringify({ ok: false, error: "Destination bucket not found" });

      const [maxRow] = await db
        .select({ max: sql<number>`COALESCE(MAX(${items.sortOrder}), -1)` })
        .from(items)
        .where(eq(items.bucketId, destBucketId));

      await db
        .update(items)
        .set({
          bucketId: destBucketId,
          sortOrder: (maxRow?.max ?? -1) + 1,
          updatedAt: new Date(),
        })
        .where(eq(items.id, itemId));
      assignEveryone(db, itemId, destBucketId);
      refreshItemReminders(db, [itemId]);

      revalidatePath("/");
      return JSON.stringify({ ok: true });
    }

    case "list_items": {
      const bucketId = Number(args.bucket_id);
      const includeCompleted = Boolean(args.include_completed ?? false);

      const [bucket] = await db
        .select({ id: buckets.id })
        .from(buckets)
        .where(
          and(eq(buckets.id, bucketId), inArray(buckets.id, memberBucketIds(userId)), inLiveBucket)
        );
      if (!bucket) return JSON.stringify({ ok: false, error: "Bucket not found" });

      const rows = await selectItemDetails().where(
        includeCompleted
          ? and(eq(items.bucketId, bucketId), isNull(items.deletedAt))
          : and(eq(items.bucketId, bucketId), isNull(items.deletedAt), notCompleted)
      );

      const assignees = await assigneesByItem(rows.map((r) => r.id));
      return JSON.stringify(
        rows.map((row) => itemDetails(row, assignees.get(row.id) ?? [], userId, timezone))
      );
    }

    case "search_items": {
      const keyword = args.keyword ? String(args.keyword).trim() : null;
      const deadlineFilter = (args.deadline_filter as string | undefined) ?? "all";
      const bucketId = args.bucket_id !== undefined ? Number(args.bucket_id) : null;
      const includeCompleted = Boolean(args.include_completed ?? false);
      const completedWithinDays =
        args.completed_within_days !== undefined ? Number(args.completed_within_days) : null;
      const dueWithinDays =
        args.due_within_days !== undefined ? Number(args.due_within_days) : null;

      const now = new Date();
      const wantsCompleted = includeCompleted || completedWithinDays !== null;

      const conditions = [
        inArray(items.bucketId, memberBucketIds(userId)),
        isNull(items.deletedAt),
        ...(wantsCompleted ? [] : [notCompleted]),
        ...(bucketId !== null ? [eq(items.bucketId, bucketId)] : []),
        ...(completedWithinDays !== null
          ? [gte(items.completedAt, new Date(now.getTime() - completedWithinDays * 86_400_000))]
          : []),
        ...(dueWithinDays !== null
          ? [lte(items.deadline, new Date(now.getTime() + dueWithinDays * 86_400_000))]
          : []),
      ];

      const rows = await db
        .select({ ...ITEM_DETAIL_COLUMNS, bucketName: buckets.name })
        .from(items)
        .innerJoin(buckets, eq(buckets.id, items.bucketId))
        .where(and(...conditions, inLiveBucket))
        .orderBy(
          ...(args.sort === "oldest"
            ? [asc(items.createdAt), asc(items.id)]
            : args.sort === "newest"
              ? [desc(items.createdAt), desc(items.id)]
              : [])
        );

      const assignees = await assigneesByItem(rows.map((r) => r.id));
      const keywordWords = keyword ? keyword.toLowerCase().split(/\s+/).filter(Boolean) : null;

      const enriched = rows
        .filter((row) => {
          if (!keywordWords) return true;
          const lower = row.title.toLowerCase();
          return keywordWords.every((w) => lower.includes(w));
        })
        .map((row) => ({
          ...itemDetails(row, assignees.get(row.id) ?? [], userId, timezone),
          bucket: row.bucketName,
        }))
        .filter((row) => {
          if (deadlineFilter === "all") return true;
          if (!row.deadlineRelative) return false;
          if (deadlineFilter === "overdue") return row.deadlineRelative.startsWith("overdue");
          if (deadlineFilter === "today") {
            return row.deadlineRelative === "today" || row.deadlineRelative === "overdue today";
          }
          if (deadlineFilter === "tomorrow") return row.deadlineRelative === "tomorrow";
          if (deadlineFilter === "this_week") {
            return (
              row.deadlineRelative === "today" ||
              row.deadlineRelative === "overdue today" ||
              row.deadlineRelative === "tomorrow" ||
              row.deadlineRelative.startsWith("in ")
            );
          }
          return true;
        });

      return JSON.stringify(enriched);
    }

    default:
      return JSON.stringify({ ok: false, error: `Unknown tool: ${call.name}` });
  }
}

export async function getUpcomingItems(userId: number, timezone: string): Promise<UpcomingItem[]> {
  const weekFromNow = new Date(Date.now() + 7 * 86_400_000);

  const rows = await db
    .select({
      id: items.id,
      title: items.title,
      deadline: items.deadline,
      deadlineTimezone: items.deadlineTimezone,
      bucketName: buckets.name,
    })
    .from(items)
    .innerJoin(buckets, eq(buckets.id, items.bucketId))
    .where(
      and(
        inArray(items.bucketId, memberBucketIds(userId)),
        isNull(items.deletedAt),
        inLiveBucket,
        activeOnly,
        lte(items.deadline, weekFromNow)
      )
    );

  return rows
    .filter((row): row is typeof row & { deadline: Date } => row.deadline !== null)
    .map((row) => ({
      id: row.id,
      title: row.title,
      bucket: row.bucketName,
      deadlineRelative: deadlineRelative(row.deadline, row.deadlineTimezone, timezone),
      deadline: row.deadline,
      deadlineTimezone: row.deadlineTimezone,
    }))
    .sort((a, b) => a.deadline.getTime() - b.deadline.getTime());
}
