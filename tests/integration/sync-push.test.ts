import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";
import type * as SessionModule from "@/lib/auth/session";
import { db } from "@/lib/db";
import { itemAssignees, items, syncDevices, users } from "@/lib/db/schema";
import { ITEM_GONE_ERROR } from "@/constants";
import { newItemId } from "@/lib/items/item-id";
import { applyPush } from "@/lib/sync/push";
import { POST } from "@/app/api/v1/sync/push/route";
import {
  HOUR,
  MINUTE,
  reminderOf,
  remindersQueued,
  resetSchedulerEnvironment,
  runSchedulerAt,
  seedBucket,
  seedItem,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import {
  PUSH_MAX_MUTATIONS,
  SYNC_PROTOCOL_HEADER,
  SYNC_PROTOCOL_VERSION,
} from "@heycapy/core/sync/constants";

const session = vi.hoisted(() => ({ userId: 0, email: "", signedIn: true }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof SessionModule>()),
  getSession: async () => (session.signedIn ? session : null),
  requireApiSession: async () =>
    session.signedIn ? [session, null] : [null, new Response("Unauthorized", { status: 401 })],
}));

const T0 = new Date("2026-03-10T12:00:00Z");

beforeEach(() => {
  useSchedulerEnvironment(T0);
  session.signedIn = true;
});
afterEach(() => resetSchedulerEnvironment());

const itemOf = (id: string) => db.select().from(items).where(eq(items.id, id)).get();
const lastSeqOf = (userId: number, deviceId: string) =>
  db
    .select()
    .from(syncDevices)
    .where(and(eq(syncDevices.userId, userId), eq(syncDevices.deviceId, deviceId)))
    .get()?.lastSeq;
const assigneesOf = (id: string) =>
  db
    .select()
    .from(itemAssignees)
    .where(eq(itemAssignees.itemId, id))
    .all()
    .map((a) => a.userId);

async function setup() {
  const owner = await seedUser();
  const friend = await seedUser();
  const bucketId = await seedBucket(owner);
  await seedMember(bucketId, friend);
  return { owner, friend, bucketId, device: crypto.randomUUID() };
}

describe("applyPush", () => {
  it("applies a create, a patch and a delete in order, with the id the device chose", async () => {
    const { owner, bucketId, device } = await setup();
    const id = newItemId();

    const results = applyPush(
      db,
      owner,
      device,
      [
        { seq: 1, type: "item.create", id, bucketId, title: "pay rent", deadline: "2026-03-20" },
        { seq: 2, type: "item.patch", id, patch: { title: "pay the rent" } },
        { seq: 3, type: "item.patch", id, patch: { status: ITEM_STATUS.completed } },
      ],
      T0
    );

    expect(results).toEqual([
      { seq: 1, result: "applied" },
      { seq: 2, result: "applied" },
      { seq: 3, result: "applied" },
    ]);
    expect(itemOf(id)).toMatchObject({
      title: "pay the rent",
      status: ITEM_STATUS.completed,
      completedBy: owner,
      userId: owner,
    });
    expect(lastSeqOf(owner, device)).toBe(3);

    expect(applyPush(db, owner, device, [{ seq: 4, type: "item.delete", id }], T0)).toEqual([
      { seq: 4, result: "applied" },
    ]);
    expect(itemOf(id)?.deletedBy).toBe(owner);
  });

  describe("asking to be reminded at another time", () => {
    const inHours = (hours: number) => new Date(T0.getTime() + hours * HOUR);
    const nextOf = async (id: string) => (await reminderOf(id)).nextReminderAt;

    const alone = async () => {
      const owner = await seedUser();
      return { owner, bucketId: await seedBucket(owner), device: crypto.randomUUID() };
    };

    it("reminds then and keeps the date, and can be taken back", async () => {
      const { owner, bucketId, device } = await alone();
      const id = await seedItem(owner, bucketId, { deadline: inHours(6) });
      const ask = { seq: 1, type: "item.remind", id, at: inHours(1).toISOString() };

      expect(applyPush(db, owner, device, [ask], T0)).toEqual([{ seq: 1, result: "applied" }]);
      expect(await nextOf(id)).toEqual(inHours(1));
      expect(itemOf(id)?.deadline).toEqual(inHours(6));

      await runSchedulerAt(new Date(inHours(1).getTime() + 5000));
      expect(await remindersQueued(id)).toBe(1);
      expect(await nextOf(id)).toEqual(inHours(6));

      const again = { seq: 2, type: "item.remind", id, at: inHours(3).toISOString() };
      const back = { seq: 3, type: "item.remind", id, at: null };
      applyPush(db, owner, device, [again, back], inHours(2));
      expect(await nextOf(id)).toEqual(inHours(6));
    });

    it("reminds late, once, when it arrives after the time is over", async () => {
      const { owner, bucketId, device } = await alone();
      const id = await seedItem(owner, bucketId, { deadline: inHours(6) });
      const ask = { seq: 1, type: "item.remind", id, at: inHours(1).toISOString() };

      applyPush(db, owner, device, [ask], inHours(2));
      await runSchedulerAt(new Date(inHours(2).getTime() + MINUTE));
      await runSchedulerAt(new Date(inHours(2).getTime() + 2 * MINUTE));
      expect(await remindersQueued(id)).toBe(1);
    });

    it("is refused for someone who can't see the item", async () => {
      const { owner, bucketId } = await alone();
      const id = await seedItem(owner, bucketId, { deadline: inHours(6) });
      const stranger = await seedUser();
      const ask = { seq: 1, type: "item.remind", id, at: inHours(1).toISOString() };
      expect(applyPush(db, stranger, crypto.randomUUID(), [ask], T0)).toEqual([
        { seq: 1, result: "rejected", reason: ITEM_GONE_ERROR },
      ]);
      expect(await nextOf(id)).toEqual(inHours(6));
    });
  });

  describe("moving one date", () => {
    const ZONE = "Asia/Kolkata";
    const move = (id: string, seq: number, deadline: string, clock = ZONE) => ({
      seq,
      type: "item.move",
      id,
      deadline,
      clock,
    });

    it("moves this one of a repeat, and the next keeps its usual day", async () => {
      const { owner, bucketId, device } = await setup();
      const usual = new Date("2026-03-10T09:00:00Z");
      const id = await seedItem(owner, bucketId, { deadline: usual });
      const recurring = JSON.stringify({ enabled: true, frequency: "weekly", interval: 1 });
      db.update(items).set({ recurring, deadlineTimezone: ZONE }).where(eq(items.id, id)).run();

      const tick = { seq: 2, type: "item.patch", id, patch: { status: ITEM_STATUS.completed } };
      expect(applyPush(db, owner, device, [move(id, 1, "2026-03-11T09:00:00.000Z")], T0)).toEqual([
        { seq: 1, result: "applied" },
      ]);
      expect(itemOf(id)).toMatchObject({
        deadline: new Date("2026-03-11T09:00:00Z"),
        scheduledAt: usual,
      });

      applyPush(db, owner, device, [tick], T0);
      const next = db
        .select()
        .from(items)
        .where(and(eq(items.bucketId, bucketId), eq(items.status, ITEM_STATUS.active)))
        .get();
      expect(next?.deadline).toEqual(new Date("2026-03-17T09:00:00Z"));
    });

    it("reads a whole day on the clock it was picked on", async () => {
      const { owner, bucketId, device } = await setup();
      const id = newItemId();
      const create = { seq: 1, type: "item.create", id, bucketId, title: "a", deadline: null };
      applyPush(db, owner, device, [create, move(id, 2, "2026-03-11")], T0);
      expect(itemOf(id)).toMatchObject({
        deadline: new Date("2026-03-10T18:30:00Z"),
        deadlineTimezone: ZONE,
      });
    });

    it("is refused for a stranger, an unknown clock and a date that isn't one", async () => {
      const { owner, bucketId, device } = await setup();
      const before = new Date("2026-03-10T15:00:00Z");
      const id = await seedItem(owner, bucketId, { deadline: before });
      const stranger = await seedUser();
      const refused = [
        ...applyPush(db, stranger, crypto.randomUUID(), [move(id, 1, "2026-03-11")], T0),
        ...applyPush(
          db,
          owner,
          device,
          [move(id, 1, "2026-03-11", "Mars/Base"), move(id, 2, "soon")],
          T0
        ),
      ];
      expect(refused.map(({ result }) => result)).toEqual(["rejected", "rejected", "rejected"]);
      expect(itemOf(id)?.deadline).toEqual(before);
    });
  });

  it("changes nothing when the same changes are sent again", async () => {
    const { owner, friend, bucketId, device } = await setup();
    const id = newItemId();
    const batch = [
      { seq: 1, type: "item.create", id, bucketId, title: "a", deadline: null },
      { seq: 2, type: "item.patch", id, patch: { assigneeIds: [friend], title: "b" } },
    ];
    applyPush(db, owner, device, batch, T0);
    const after = { item: itemOf(id), assignees: assigneesOf(id) };

    const again = applyPush(db, owner, device, batch, new Date(T0.getTime() + HOUR));

    expect(again).toEqual([
      { seq: 1, result: "duplicate" },
      { seq: 2, result: "duplicate" },
    ]);
    expect({ item: itemOf(id), assignees: assigneesOf(id) }).toEqual(after);
  });

  it("applies only the new part of a batch that was partly sent before", async () => {
    const { owner, bucketId, device } = await setup();
    const [a, b] = [newItemId(), newItemId()];
    const first = { seq: 1, type: "item.create", id: a, bucketId, title: "a", deadline: null };
    const second = { seq: 2, type: "item.create", id: b, bucketId, title: "b", deadline: null };
    applyPush(db, owner, device, [first], T0);

    expect(applyPush(db, owner, device, [first, second], T0)).toEqual([
      { seq: 1, result: "duplicate" },
      { seq: 2, result: "applied" },
    ]);
    expect(itemOf(b)?.title).toBe("b");
  });

  it("refuses a change for good, moves on, and does not refuse it a second time", async () => {
    const { owner, device } = await setup();
    const stranger = await seedUser();
    const strangerBucket = await seedBucket(stranger);
    const theirs = await seedItem(stranger, strangerBucket, {
      deadline: new Date(T0.getTime() + HOUR),
    });
    const change = { seq: 1, type: "item.patch", id: theirs, patch: { title: "mine now" } };

    expect(applyPush(db, owner, device, [change], T0)).toEqual([
      { seq: 1, result: "rejected", reason: ITEM_GONE_ERROR },
    ]);
    expect(applyPush(db, owner, device, [change], T0)).toEqual([{ seq: 1, result: "duplicate" }]);
    expect(itemOf(theirs)?.title).toBe("pay rent");
    expect(lastSeqOf(owner, device)).toBe(1);
  });

  it("refuses an invalid or unknown change and still applies the ones after it", async () => {
    const { owner, bucketId, device } = await setup();
    const id = newItemId();

    const results = applyPush(
      db,
      owner,
      device,
      [
        { seq: 1, type: "item.create", id: "not-a-uuid", bucketId, title: "x", deadline: null },
        { seq: 2, type: "item.teleport" },
        { seq: 3, type: "item.create", id, bucketId, title: "ok", deadline: null },
      ],
      T0
    );

    expect(results.map((r) => r.result)).toEqual(["rejected", "rejected", "applied"]);
    expect(itemOf(id)?.title).toBe("ok");
  });

  it("refuses what the rules refuse", async () => {
    const { owner, bucketId, device } = await setup();
    const stranger = await seedUser();
    const id = newItemId();

    const results = applyPush(
      db,
      owner,
      device,
      [
        { seq: 1, type: "item.create", id, bucketId, title: "  ", deadline: null },
        { seq: 2, type: "item.create", id, bucketId: 999999, title: "x", deadline: null },
        {
          seq: 3,
          type: "item.create",
          id,
          bucketId,
          title: "x",
          deadline: null,
          assigneeIds: [stranger],
        },
      ],
      T0
    );

    expect(results.map((r) => r.result)).toEqual(["rejected", "rejected", "rejected"]);
    expect(itemOf(id)).toBeUndefined();
  });

  it("does not let a create take over an id that exists", async () => {
    const { owner, bucketId, device } = await setup();
    const stranger = await seedUser();
    const strangerBucket = await seedBucket(stranger);
    const theirs = await seedItem(stranger, strangerBucket, {
      deadline: new Date(T0.getTime() + HOUR),
    });
    const before = itemOf(theirs);

    const results = applyPush(
      db,
      owner,
      device,
      [{ seq: 1, type: "item.create", id: theirs, bucketId, title: "mine", deadline: null }],
      T0
    );

    expect(results).toEqual([{ seq: 1, result: "rejected", reason: "That item already exists" }]);
    expect(itemOf(theirs)).toEqual(before);
  });

  it("keeps each device's, and each person's, sequence apart", async () => {
    const { owner, friend, bucketId, device } = await setup();
    const other = crypto.randomUUID();
    const create = (id: string) => ({
      seq: 1,
      type: "item.create",
      id,
      bucketId,
      title: "x",
      deadline: null,
    });

    const results = [
      applyPush(db, owner, device, [create(newItemId())], T0),
      applyPush(db, owner, other, [create(newItemId())], T0),
      applyPush(db, friend, device, [create(newItemId())], T0),
    ].flat();

    expect(results.map((r) => r.result)).toEqual(["applied", "applied", "applied"]);
  });

  it("leaves a change that crashed halfway undone, with its sequence, so a retry applies it", async () => {
    const { owner, bucketId, device } = await setup();
    const [a, b] = [newItemId(), newItemId()];
    const batch = [
      { seq: 1, type: "item.create", id: a, bucketId, title: "a", deadline: "2026-03-20" },
      { seq: 2, type: "item.create", id: b, bucketId, title: "b", deadline: "2026-03-20" },
    ];
    db.run(
      `CREATE TRIGGER fail_second BEFORE INSERT ON items WHEN NEW.title = 'b' BEGIN SELECT RAISE(ABORT, 'write failed'); END`
    );
    try {
      expect(() => applyPush(db, owner, device, batch, T0)).toThrow();
    } finally {
      db.run(`DROP TRIGGER fail_second`);
    }
    expect(itemOf(a)?.title).toBe("a");
    expect(itemOf(b)).toBeUndefined();
    expect(lastSeqOf(owner, device)).toBe(1);

    expect(applyPush(db, owner, device, batch, T0)).toEqual([
      { seq: 1, result: "duplicate" },
      { seq: 2, result: "applied" },
    ]);
  });

  it("undoes the change when saving the sequence fails", async () => {
    const { owner, bucketId, device } = await setup();
    const id = newItemId();
    db.run(
      `CREATE TRIGGER fail_seq BEFORE INSERT ON sync_devices BEGIN SELECT RAISE(ABORT, 'write failed'); END`
    );
    try {
      expect(() =>
        applyPush(
          db,
          owner,
          device,
          [{ seq: 1, type: "item.create", id, bucketId, title: "a", deadline: null }],
          T0
        )
      ).toThrow();
    } finally {
      db.run(`DROP TRIGGER fail_seq`);
    }
    expect(itemOf(id)).toBeUndefined();
  });
});

describe("sync_devices", () => {
  it("goes with the account", async () => {
    const { owner, bucketId, device } = await setup();
    applyPush(
      db,
      owner,
      device,
      [{ seq: 1, type: "item.create", id: newItemId(), bucketId, title: "a", deadline: null }],
      T0
    );
    expect(lastSeqOf(owner, device)).toBe(1);

    db.delete(users).where(eq(users.id, owner)).run();

    expect(lastSeqOf(owner, device)).toBeUndefined();
  });
});

describe("POST /api/v1/sync/push", () => {
  const post = (body: unknown, version: string | null = String(SYNC_PROTOCOL_VERSION)) =>
    POST(
      new Request("http://localhost/api/v1/sync/push", {
        method: "POST",
        headers: version === null ? {} : { [SYNC_PROTOCOL_HEADER]: version },
        body: typeof body === "string" ? body : JSON.stringify(body),
      })
    );

  it("answers 401 without a session", async () => {
    session.signedIn = false;
    expect((await post({ deviceId: crypto.randomUUID(), mutations: [] })).status).toBe(401);
  });

  it("answers 400 to a body that isn't the protocol, and changes nothing", async () => {
    const { owner } = await setup();
    session.userId = owner;
    const device = crypto.randomUUID();
    const one = { seq: 1, type: "item.delete", id: newItemId() };

    const bad = [
      "{not json",
      { mutations: [] },
      { deviceId: "nope", mutations: [] },
      { deviceId: device, mutations: [{ type: "item.delete" }] },
      { deviceId: device, mutations: [{ ...one, seq: 0 }] },
      {
        deviceId: device,
        mutations: [
          { ...one, seq: 2 },
          { ...one, seq: 2 },
        ],
      },
      {
        deviceId: device,
        mutations: [
          { ...one, seq: 3 },
          { ...one, seq: 2 },
        ],
      },
      {
        deviceId: device,
        mutations: Array.from({ length: PUSH_MAX_MUTATIONS + 1 }, (_, i) => ({
          ...one,
          seq: i + 1,
        })),
      },
    ];
    for (const body of bad) expect((await post(body)).status).toBe(400);
    expect(lastSeqOf(owner, device)).toBeUndefined();
  });

  it("wants the protocol version, and answers 426 to one that is no longer served", async () => {
    const { owner, bucketId } = await setup();
    session.userId = owner;
    const id = newItemId();
    const body = {
      deviceId: crypto.randomUUID(),
      mutations: [{ seq: 1, type: "item.create", id, bucketId, title: "a", deadline: null }],
    };

    expect((await post(body, null)).status).toBe(400);
    expect((await post(body, "soon")).status).toBe(400);
    const old = await post(body, "0");
    expect(old.status).toBe(426);
    expect(await old.json()).toMatchObject({ minProtocol: 1 });
    expect(itemOf(id)).toBeUndefined();
  });

  it("answers 413 to a body that is too large", async () => {
    const { owner } = await setup();
    session.userId = owner;
    expect((await post("x".repeat(1_000_001))).status).toBe(413);
  });

  it("applies the changes for the signed-in person and returns each result", async () => {
    const { owner, bucketId } = await setup();
    session.userId = owner;
    const device = crypto.randomUUID();
    const id = newItemId();
    const body = {
      deviceId: device,
      mutations: [{ seq: 1, type: "item.create", id, bucketId, title: "a", deadline: null }],
    };

    const response = await post(body);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ results: [{ seq: 1, result: "applied" }] });
    expect(itemOf(id)?.userId).toBe(owner);

    expect(await (await post(body)).json()).toEqual({
      results: [{ seq: 1, result: "duplicate" }],
    });
  });
});
