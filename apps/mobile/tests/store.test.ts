import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { syncOnce } from "@heycapy/core/sync/engine";
import { listBucketItems } from "@heycapy/core/items/list";
import type { Transport } from "@heycapy/core/sync/ports";
import type { PullPage, PullRecord } from "@heycapy/core/sync/wire";
import type { Database } from "@/sync/database";
import { sqliteStorage } from "@/sync/storage";
import { createSyncStore } from "@/sync/store";
import { testDatabase } from "./sqlite";

type ItemRecord = Extract<PullRecord, { entity: "item" }>;
type Patch = { type: string; seq: number; id: string; title?: string; patch: { status: string } };
type Verdict = { result: "applied" } | { result: "rejected"; reason: string };

const ME = 9;
const NOW = "2026-12-27T10:00:00.000Z";
const id = (n: number) => `00000000-0000-7000-8000-00000000000${n}`;

const item = (n: number, status: string, rev: number): ItemRecord => ({
  entity: "item",
  id: id(n),
  rev,
  data: {
    id: id(n),
    bucketId: 1,
    title: `item ${n}`,
    status,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    sortOrder: n,
    assigneeIds: [],
  } as unknown as ItemRecord["data"],
});

// A server with two items. `hold` keeps every answer to a pull back until it is let go
function world(verdict: (patch: Patch) => Verdict = () => ({ result: "applied" })) {
  const rows = new Map([1, 2].map((n) => [id(n), item(n, "active", n)]));
  let rev = 2;
  let offline = false;
  let signedOut = false;
  let held: Promise<void> | null = null;
  const answer = (body: unknown, status = 200) => ({ status, json: async () => body });

  const transport: Transport = async (path, init) => {
    if (offline) throw new TypeError("offline");
    if (signedOut) return answer({}, 401);
    if (init?.body) {
      const { mutations } = JSON.parse(init.body) as { mutations: Patch[] };
      return answer({
        results: mutations.map((m) => {
          const said = verdict(m);
          const row = rows.get(m.id);
          if (said.result === "applied" && m.type === "item.create") {
            rev += 1;
            const made = item(3, "active", rev);
            rows.set(m.id, { ...made, data: { ...made.data, title: m.title ?? "" } });
          } else if (said.result === "applied" && row) {
            rev += 1;
            rows.set(m.id, { ...row, rev, data: { ...row.data, status: m.patch.status } });
          }
          return { seq: m.seq, ...said };
        }),
      });
    }
    await held;
    const cursor = Number(new URL(path, "http://x").searchParams.get("cursor"));
    const page: PullPage & { schema: number } = {
      reset: false,
      cursor: rev,
      more: false,
      schema: 1,
      tombstones: [],
      records: [...rows.values()].filter((r) => r.rev > cursor),
    };
    return answer(page);
  };

  return {
    transport,
    rows,
    setOffline: (value: boolean) => void (offline = value),
    signOutRemotely: () => void (signedOut = true),
    hold() {
      let release = () => {};
      held = new Promise((resolve) => {
        release = resolve;
      });
      return () => {
        held = null;
        release();
      };
    },
  };
}

function phone(server: ReturnType<typeof world>, db: Database = testDatabase()) {
  const storage = sqliteStorage({ open: async () => db, newId: randomUUID });
  const store = createSyncStore({
    userId: ME,
    storage,
    round: () => syncOnce(storage, server.transport, ME),
  });
  const statuses = () => {
    const { snapshot } = store.getState();
    if (!snapshot) return [];
    const { queue, readAt } = snapshot;
    return listBucketItems(snapshot.records, 1, "manual", {
      queue,
      userId: ME,
      zone: "UTC",
      now: readAt,
    }).map((i) => i.status);
  };
  const tick = (n: number, status = "completed") =>
    store.change({ type: "item.patch", id: id(n), patch: { status } });
  return { store, storage, statuses, tick };
}

const settled = (check: () => void) => vi.waitFor(check, { interval: 2 });

describe("ticking on the phone", () => {
  let stop = () => {};
  afterEach(() => stop());

  it("shows at once without a connection and is sent when there is one", async () => {
    const server = world();
    const { store, statuses, tick } = phone(server);
    await store.refresh();
    server.setOffline(true);

    expect(await tick(1)).toBe(true);
    expect(statuses()).toEqual(["completed", "active"]);
    await settled(() => expect(store.getState().status).toBe("retry"));
    expect(await store.countUnsent()).toBe(1);
    expect(server.rows.get(id(1))?.data.status).toBe("active");

    server.setOffline(false);
    await store.refresh();
    expect(server.rows.get(id(1))?.data.status).toBe("completed");
    expect(statuses()).toEqual(["completed", "active"]);
    expect(await store.countUnsent()).toBe(0);
    expect(store.getState().snapshot?.queue).toEqual([]);
  });

  it("an item added offline shows at once and reaches the server once", async () => {
    const server = world();
    const { store, statuses } = phone(server);
    await store.refresh();
    server.setOffline(true);
    const added = { id: id(3), bucketId: 1, title: "new", deadline: null };
    expect(await store.change({ type: "item.create", ...added })).toBe(true);
    expect(statuses()).toEqual(["active", "active", "active"]);
    await settled(() => expect(store.getState().status).toBe("retry"));

    server.setOffline(false);
    await store.refresh();
    await store.refresh();
    expect(server.rows.get(id(3))?.data.title).toBe("new");
    expect(statuses()).toEqual(["active", "active", "active"]);
    expect(await store.countUnsent()).toBe(0);
  });

  it("never unticks the first while a second is ticked during its sync", async () => {
    const server = world();
    const { store, statuses, tick } = phone(server);
    await store.refresh();
    const seen: string[] = [];
    stop = store.subscribe(() => seen.push(statuses()[0] ?? "gone"));

    const release = server.hold();
    await tick(1);
    await vi.waitFor(() => expect(server.rows.get(id(1))?.data.status).toBe("completed"), {
      interval: 2,
    });
    await tick(2);
    expect(statuses()).toEqual(["completed", "completed"]);
    release();
    await store.refresh();

    expect(statuses()).toEqual(["completed", "completed"]);
    expect(new Set(seen)).toEqual(new Set(["completed"]));
    expect(store.getState().snapshot?.queue).toEqual([]);
  });

  it("an undo during the sync of its tick wins", async () => {
    const server = world();
    const { store, statuses, tick } = phone(server);
    await store.refresh();
    const release = server.hold();
    await tick(1);
    await vi.waitFor(() => expect(server.rows.get(id(1))?.data.status).toBe("completed"), {
      interval: 2,
    });
    await tick(1, "active");
    expect(statuses()).toEqual(["active", "active"]);
    release();
    await store.refresh();
    expect(statuses()).toEqual(["active", "active"]);
    expect(server.rows.get(id(1))?.data.status).toBe("active");
  });

  it("a refused tick comes undone and says why until it is dismissed", async () => {
    const server = world(() => ({ result: "rejected", reason: "no longer a member" }));
    const { store, statuses, tick } = phone(server);
    await store.refresh();
    await tick(1);
    await store.refresh();
    expect(statuses()).toEqual(["active", "active"]);
    expect(store.getState().snapshot?.refusals).toMatchObject([
      { title: "item 1", reason: "no longer a member" },
    ]);
    await store.dismissRefusals();
    expect(store.getState().snapshot?.refusals).toEqual([]);
  });

  it("says so when the phone can't save the tick", async () => {
    const db = testDatabase();
    let full = false;
    const { store, statuses, tick } = phone(world(), {
      ...db,
      runAsync: (sql, params) =>
        full && sql.includes("INTO queue")
          ? Promise.reject(new Error("disk full"))
          : db.runAsync(sql, params),
    });
    await store.refresh();
    full = true;
    expect(await tick(1)).toBe(false);
    expect(store.getState().status).toBe("failed");
    expect(statuses()).toEqual(["active", "active"]);
  });

  it("signed out from another device: the rows go, the unsent tick waits", async () => {
    const server = world();
    const { store, storage, tick } = phone(server);
    const signedOut = vi.fn(async () => {});
    store.start(false, signedOut);
    await store.refresh();
    server.signOutRemotely();
    await tick(1);
    await settled(() => expect(signedOut).toHaveBeenCalledTimes(1));
    expect(await storage.records()).toEqual([]);
    expect(await storage.queue()).toHaveLength(1);
  });

  it("signing out here clears everything", async () => {
    const server = world();
    const { store, storage, tick } = phone(server);
    await store.refresh();
    server.setOffline(true);
    await tick(1);
    await store.clear();
    expect([await storage.records(), await storage.queue()]).toEqual([[], []]);
  });
});
