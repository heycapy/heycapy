import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { items } from "@/lib/db/schema";
import { pull } from "@/lib/sync/pull";
import {
  HOUR,
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const T0 = new Date("2026-03-10T12:00:00Z");

beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

const BUCKET_FIELDS = [
  "archivedAt",
  "color",
  "createdAt",
  "deletedAt",
  "fieldSchema",
  "icon",
  "id",
  "isPrivate",
  "itemsRules",
  "name",
  "notificationsRules",
  "personalityRules",
  "sortOrder",
  "updatedAt",
  "userId",
];

const ITEM_FIELDS = [
  "assigneeIds",
  "bucketId",
  "completedAt",
  "completedBy",
  "createdAt",
  "deadline",
  "deadlineTimezone",
  "deletedAt",
  "deletedBy",
  "description",
  "externalId",
  "externalUrl",
  "id",
  "notifiedAt",
  "overdueNotifiedAt",
  "properties",
  "recurring",
  "remindNotBefore",
  "reminderOffsets",
  "rev",
  "scheduledAt",
  "sortOrder",
  "source",
  "status",
  "title",
  "updatedAt",
  "urgent",
  "userId",
];

const REMINDER_FIELDS = [
  "itemId",
  "nextOverdueAt",
  "nextReminderAt",
  "notifiedAt",
  "overdueNotifiedAt",
];

describe("what a pull page sends", () => {
  it("holds exactly the fields the wire types name, and no integration secrets", async () => {
    const owner = await seedUser();
    const bucketId = await seedBucket(owner);
    const id = await seedItem(owner, bucketId, { deadline: new Date(T0.getTime() + 2 * HOUR) });

    const page = pull(db, owner, 0, 100);
    if (page.reset) throw new Error("unexpected reset");
    const data = (entity: string) => page.records.find((r) => r.entity === entity)?.data;

    expect(Object.keys(data("bucket") ?? {}).sort()).toEqual(BUCKET_FIELDS);
    expect(Object.keys(data("item") ?? {}).sort()).toEqual(ITEM_FIELDS);
    expect(Object.keys(data("item_reminder") ?? {}).sort()).toEqual(REMINDER_FIELDS);

    const row = db.select().from(items).where(eq(items.id, id)).get();
    const sent = page.records.find((r) => r.entity === "item");
    expect(sent?.data).toMatchObject({ deadline: row?.deadline?.toISOString() });
  });

  it("sends a date the way JSON would have sent the Date", async () => {
    const owner = await seedUser();
    const bucketId = await seedBucket(owner);
    const id = await seedItem(owner, bucketId, { deadline: new Date(T0.getTime() + HOUR) });

    const page = pull(db, owner, 0, 100);
    if (page.reset) throw new Error("unexpected reset");
    const item = page.records.find((r) => r.entity === "item");
    const row = db.select().from(items).where(eq(items.id, id)).get();
    expect(row?.createdAt).toBeInstanceOf(Date);
    expect(item?.entity === "item" && item.data.createdAt).toBe(
      JSON.parse(JSON.stringify(row?.createdAt))
    );
  });
});
