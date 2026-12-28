import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";
import type { BucketChannels } from "@heycapy/core/buckets/settings";
import { GET as channelsOf, PATCH as pick } from "@/app/api/v1/buckets/[id]/channels/route";
import { PATCH as patchBucket } from "@/app/api/v1/buckets/[id]/route";
import { GET as keyOf, POST as newKey } from "@/app/api/v1/buckets/[id]/webhook/route";
import { POST as sendItem } from "@/app/api/webhook/[bucketId]/route";
import { parseBucketSettings } from "@/components/buckets/parseBucketSettings";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { db } from "@/lib/db";
import { bucketMembers, buckets, notificationQueue } from "@/lib/db/schema";
import { saveWebhook } from "@/lib/notifications/outgoing-webhooks";
import { patchReminderSettings } from "@/lib/notifications/reminder-settings";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

beforeEach(() => useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z")));
afterEach(() => {
  vi.unstubAllEnvs();
  resetSchedulerEnvironment();
});

type Route = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>;

function as(userId: number, bucketId: number) {
  const authorization = `Bearer ${issueApiToken(db, userId, "iPhone")}`;
  return (route: Route, method: string, body?: unknown) =>
    route(
      new Request("http://localhost/x", {
        method,
        headers: { authorization },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      }),
      { params: Promise.resolve({ id: String(bucketId) }) }
    );
}

const send = (bucketId: number, key: string) =>
  sendItem(
    new Request("http://localhost/x", {
      method: "POST",
      headers: { authorization: `Bearer ${key}` },
      body: JSON.stringify({ title: "parcel" }),
    }),
    { params: Promise.resolve({ bucketId: String(bucketId) }) }
  );

async function app(userId: number, name: string): Promise<number> {
  const saved = await saveWebhook(userId, {
    id: null,
    name,
    url: "http://localhost:9/hook",
    isDefault: false,
  });
  if (!saved.ok) throw new Error(saved.error);
  return saved.webhook.id;
}

const rowOf = (bucketId: number) => {
  const row = db.select().from(buckets).where(eq(buckets.id, bucketId)).get();
  if (!row) throw new Error("no bucket");
  return row;
};

describe("a person's channels for a bucket", () => {
  it("can be their own, and follow tweaks again", async () => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const slack = await app(userId, "slack");
    const call = as(userId, bucketId);
    const read = async () => (await (await call(channelsOf, "GET")).json()) as BucketChannels;

    expect(await read()).toMatchObject({
      working: expect.arrayContaining(["telegram"]),
      apps: [{ id: slack, name: "slack" }],
    });

    const own = { followsTweaks: false, medium: [], webhooks: [slack] };
    expect((await call(pick, "PATCH", own)).status).toBe(204);
    expect(await read()).toMatchObject(own);
    await patchReminderSettings(userId, { medium: ["telegram"] });
    expect(await read()).toMatchObject(own);

    await call(pick, "PATCH", { ...own, followsTweaks: true });
    expect(await read()).toMatchObject({
      followsTweaks: true,
      medium: ["telegram"],
      webhooks: [],
    });
  });

  it("are theirs alone in a shared bucket", async () => {
    const owner = await seedUser();
    const member = await seedUser();
    const bucketId = await seedBucket(owner);
    await seedMember(bucketId, member);
    const ofOwner = () =>
      db
        .select({ channels: bucketMembers.channels })
        .from(bucketMembers)
        .where(and(eq(bucketMembers.bucketId, bucketId), eq(bucketMembers.userId, owner)))
        .get();
    const before = ofOwner();
    const notTheirs = await app(owner, "slack");

    const picked = { followsTweaks: false, medium: ["telegram"], webhooks: [notTheirs] };
    expect((await as(member, bucketId)(pick, "PATCH", picked)).status).toBe(204);
    expect(await (await as(member, bucketId)(channelsOf, "GET")).json()).toMatchObject({
      medium: ["telegram"],
      webhooks: [],
      apps: [],
    });
    expect(ofOwner()).toEqual(before);
  });

  it("are refused to someone outside the bucket, or when they make no sense", async () => {
    const owner = await seedUser();
    const bucketId = await seedBucket(owner);
    const own = { followsTweaks: false, medium: [], webhooks: [] };
    const stranger = as(await seedUser(), bucketId);
    expect((await stranger(channelsOf, "GET")).status).toBe(400);
    expect((await stranger(pick, "PATCH", own)).status).toBe(400);
    const call = as(owner, bucketId);
    for (const body of [{ ...own, medium: ["sms"] }, { ...own, other: 1 }, null]) {
      expect((await call(pick, "PATCH", body)).status).toBe(400);
    }
  });
});

describe("items from other apps", () => {
  it("come in with the key, and a new key replaces the old one", async () => {
    vi.stubEnv("ENCRYPTION_KEY", "ab".repeat(32));
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const call = as(userId, bucketId);
    const read = async (response: Response) => ((await response.json()) as { key: string }).key;

    expect(await read(await call(keyOf, "GET"))).toBeNull();
    const first = await read(await call(newKey, "POST"));
    expect(rowOf(bucketId).webhookKey).not.toContain(first);
    expect(await read(await call(keyOf, "GET"))).toBe(first);
    expect((await send(bucketId, first)).status).toBe(201);

    const second = await read(await call(newKey, "POST"));
    expect((await send(bucketId, first)).status).toBe(401);
    expect((await send(bucketId, second)).status).toBe(201);
  });

  it("are announced once that is switched on, and nothing else changes", async () => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const call = as(userId, bucketId);
    await call(pick, "PATCH", { followsTweaks: false, medium: ["telegram"], webhooks: [] });
    const { key } = (await (await call(newKey, "POST")).json()) as { key: string };
    const announced = () =>
      db
        .select()
        .from(notificationQueue)
        .where(eq(notificationQueue.userId, userId))
        .all()
        .flatMap(({ medium, status }) => (status === "skipped" ? [] : [medium]));

    await send(bucketId, key);
    expect(announced()).toEqual([]);

    const before = parseBucketSettings(rowOf(bucketId));
    expect((await call(patchBucket, "PATCH", { notifyOnArrival: true })).status).toBe(204);
    expect(parseBucketSettings(rowOf(bucketId))).toEqual({ ...before, notifyOnArrival: true });
    await send(bucketId, key);
    expect(announced()).toEqual(["telegram"]);
  });

  it("keep the overdue alerts and what follows tweaks", async () => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const call = as(userId, bucketId);
    await patchReminderSettings(userId, { notifyWhenOverdue: true });
    await call(patchBucket, "PATCH", { overdue: "tweaks" });
    await call(patchBucket, "PATCH", { notifyOnArrival: true });
    expect(parseBucketSettings(rowOf(bucketId))).toMatchObject({
      notifyOnArrival: true,
      notifyWhenOverdue: true,
      followsTweaks: expect.arrayContaining(["overdue"]),
    });
    await call(patchBucket, "PATCH", { overdue: false });
    expect(parseBucketSettings(rowOf(bucketId))).toMatchObject({
      notifyOnArrival: true,
      notifyWhenOverdue: false,
    });
  });

  it("are up to the owner alone", async () => {
    const owner = await seedUser();
    const member = await seedUser();
    const bucketId = await seedBucket(owner);
    await seedMember(bucketId, member);
    await as(owner, bucketId)(newKey, "POST");
    const { webhookKey } = rowOf(bucketId);
    const call = as(member, bucketId);
    expect((await call(keyOf, "GET")).status).toBe(400);
    expect((await call(newKey, "POST")).status).toBe(400);
    expect(rowOf(bucketId).webhookKey).toBe(webhookKey);
  });
});

it("needs a valid sign-in", async () => {
  const context = { params: Promise.resolve({ id: "1" }) };
  const request = () =>
    new Request("http://localhost/x", { method: "POST", headers: { authorization: "Bearer no" } });
  for (const route of [channelsOf, pick, keyOf, newKey]) {
    expect((await route(request(), context)).status).toBe(401);
  }
});
