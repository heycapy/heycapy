import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { META_CURSOR, META_DEVICE_ID, META_SCHEMA } from "@/lib/sync/client/constants";

import { enqueue, readQueue } from "@/lib/sync/client/queue";
import { readRejections } from "@/lib/sync/client/rejections";
import { applyPullPage, readMeta, readRecords, readSnapshot } from "@/lib/sync/client/store";
import type { PullPage, PullRecord } from "@heycapy/core/sync/wire";
import type { NewMutation } from "@heycapy/core/sync/types";
import { SYNC_PROTOCOL_HEADER } from "@heycapy/core/sync/constants";
import type { Transport } from "@heycapy/core/sync/ports";
import { indexedDbStorage } from "@/lib/sync/client/storage";
import { syncOnce } from "@heycapy/core/sync/engine";
import { browserTransport } from "@/lib/sync/client/transport";

const ME = 1;
const A = "00000000-0000-7000-8000-00000000000a";
const B = "00000000-0000-7000-8000-00000000000b";

const json = (body: unknown, status = 200) => Response.json(body, { status });
const empty = (cursor = 0, schema = 1) => ({
  reset: false,
  cursor,
  more: false,
  schema,
  protocol: 1,
  records: [],
  tombstones: [],
});
const bucket: PullRecord = {
  entity: "bucket",
  id: 1,
  rev: 1,
  data: { id: 1, name: "home" } as Extract<PullRecord, { entity: "bucket" }>["data"],
};
const create = (id: string): NewMutation => ({
  type: "item.create",
  id,
  bucketId: 1,
  title: id,
  deadline: null,
});

type Call = { path: string; body: { deviceId: string; mutations: { seq: number }[] } | null };
function scripted(answers: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const transport: Transport = async (path, init) => {
    const call = { path, body: init?.body ? JSON.parse(String(init.body)) : null };
    calls.push(call);
    return answers(call);
  };
  return { transport, calls };
}
const applied = (call: Call) =>
  json({ results: call.body?.mutations.map((m) => ({ seq: m.seq, result: "applied" })) });

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

describe("syncOnce", () => {
  it("sends the queue in order with one device id, then pulls", async () => {
    await enqueue(create(A));
    await enqueue(create(B));
    const { transport, calls } = scripted((c) => (c.body ? applied(c) : json(empty(7))));

    expect(await syncOnce(indexedDbStorage, transport, ME)).toEqual({ status: "ok", rejected: [] });

    expect(calls.map((c) => c.path)).toEqual([
      "/api/v1/sync/push",
      "/api/v1/sync/pull?cursor=0&limit=500",
    ]);
    expect(calls[0].body?.mutations.map((m) => m.seq)).toEqual([1, 2]);
    expect(await readQueue()).toEqual([]);
    expect(await readMeta(META_CURSOR)).toBe(7);
    expect(await readMeta(META_DEVICE_ID)).toBe(calls[0].body?.deviceId);
  });

  it("a sent change is always on the device, queued or as its row", async () => {
    await enqueue(create(A));
    const row: PullRecord = {
      entity: "item",
      id: A,
      rev: 2,
      data: { id: A, bucketId: 1 } as Extract<PullRecord, { entity: "item" }>["data"],
    };
    const queuedDuringPull: number[] = [];
    const { transport } = scripted(async (c) => {
      if (c.body) return applied(c);
      queuedDuringPull.push((await readSnapshot()).queue.length);
      return json({ ...empty(7), records: [row], more: queuedDuringPull.length === 1 });
    });
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("ok");
    expect(queuedDuringPull).toEqual([1, 1]);
    const { queue, records } = await readSnapshot();
    expect(queue).toEqual([]);
    expect(records.map((r) => r.key)).toEqual([`item:${A}`]);
  });

  it("keeps what the server took until a pull works, and sends each change once per round", async () => {
    await enqueue(create(A));
    const cut = scripted((c) => (c.body ? applied(c) : json({}, 500)));
    expect((await syncOnce(indexedDbStorage, cut.transport, ME)).status).toBe("retry");
    expect(cut.calls.filter((c) => c.body)).toHaveLength(1);
    expect(await readQueue()).toHaveLength(1);

    const back = scripted((c) =>
      c.body ? json({ results: [{ seq: 1, result: "duplicate" }] }) : json(empty(7))
    );
    expect((await syncOnce(indexedDbStorage, back.transport, ME)).status).toBe("ok");
    expect(back.calls.filter((c) => c.body)).toHaveLength(1);
    expect(await readQueue()).toEqual([]);
  });

  it("a refusal is kept even when the pull after it fails", async () => {
    await enqueue(create(A));
    const { transport } = scripted((c) =>
      c.body ? json({ results: [{ seq: 1, result: "rejected", reason: "no" }] }) : json({}, 500)
    );
    await syncOnce(indexedDbStorage, transport, ME);
    expect(await readQueue()).toEqual([]);
    expect(await readRejections()).toMatchObject([{ reason: "no" }]);
  });

  it("what the server took isn't sent again under a new device id", async () => {
    await enqueue(create(A));
    await enqueue(create(B));
    let pushes = 0;
    const { transport, calls } = scripted((c) => {
      if (!c.body) return json({}, 500);
      pushes++;
      return pushes === 1
        ? json({
            results: [
              { seq: 1, result: "duplicate" },
              { seq: 2, result: "applied" },
            ],
          })
        : applied(c);
    });
    await syncOnce(indexedDbStorage, transport, ME);
    await syncOnce(indexedDbStorage, transport, ME);
    const sent = calls.flatMap((c) => (c.body ? [c.body] : []));
    expect(sent.map((p) => p.mutations.map((m) => m.seq))).toEqual([[1, 2], [1], [1]]);
    expect(sent[2].deviceId).toBe(sent[1].deviceId);
  });

  it("uses the same device id on every round", async () => {
    await enqueue(create(A));
    const { transport, calls } = scripted((c) => (c.body ? applied(c) : json(empty())));
    await syncOnce(indexedDbStorage, transport, ME);
    await enqueue(create(B));
    await syncOnce(indexedDbStorage, transport, ME);
    const ids = calls.flatMap((c) => (c.body ? [c.body.deviceId] : []));
    expect(new Set(ids).size).toBe(1);
  });

  it("drops a rejected change and says why, and keeps going", async () => {
    await enqueue(create(A));
    await enqueue(create(B));
    const { transport } = scripted((c) =>
      c.body
        ? json({
            results: [
              { seq: 1, result: "rejected", reason: "no longer a member" },
              { seq: 2, result: "duplicate" },
            ],
          })
        : json(empty())
    );
    const outcome = await syncOnce(indexedDbStorage, transport, ME);
    expect(outcome).toEqual({
      status: "ok",
      rejected: [{ mutation: create(A), reason: "no longer a member" }],
    });
    expect(await readQueue()).toEqual([]);
    expect(await readRejections()).toMatchObject([{ title: A, reason: "no longer a member" }]);
  });

  it("sends a change again under a new device id when its number was used before", async () => {
    await enqueue(create(A));
    await enqueue(create(B));
    let first = true;
    const { transport, calls } = scripted((c) => {
      if (!c.body) return json(empty());
      if (!first) return applied(c);
      first = false;
      return json({
        results: [
          { seq: 1, result: "duplicate" },
          { seq: 2, result: "applied" },
        ],
      });
    });
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("ok");
    const pushes = calls.flatMap((c) => (c.body ? [c.body] : []));
    expect(pushes.map((p) => p.mutations.map((m) => m.seq))).toEqual([[1, 2], [1]]);
    expect(pushes[1].deviceId).not.toBe(pushes[0].deviceId);
    expect(await readQueue()).toEqual([]);
  });

  it("believes a duplicate the second time, so it never sends for ever", async () => {
    await enqueue(create(A));
    const { transport, calls } = scripted((c) =>
      c.body ? json({ results: [{ seq: 1, result: "duplicate" }] }) : json(empty())
    );
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("ok");
    expect(calls.filter((c) => c.body)).toHaveLength(2);
    expect(await readQueue()).toEqual([]);
  });

  it("keeps its device id when an answer was lost and the change had arrived", async () => {
    await enqueue(create(A));
    const lost = scripted(() => Promise.reject(new TypeError("offline")));
    await syncOnce(indexedDbStorage, lost.transport, ME);
    const id = await readMeta(META_DEVICE_ID);
    const { transport, calls } = scripted((c) =>
      c.body ? json({ results: [{ seq: 1, result: "duplicate" }] }) : json(empty())
    );
    await syncOnce(indexedDbStorage, transport, ME);
    expect(calls.filter((c) => c.body)).toHaveLength(1);
    expect(await readMeta(META_DEVICE_ID)).toBe(id);
  });

  it("keeps a change whose answer never arrived, and sends the same seq again", async () => {
    await enqueue(create(A));
    const lost = scripted(() => Promise.reject(new TypeError("offline")));
    expect((await syncOnce(indexedDbStorage, lost.transport, ME)).status).toBe("retry");
    expect((await readQueue()).map((e) => [e.seq, e.sent])).toEqual([[1, true]]);

    await enqueue({ type: "item.patch", id: A, patch: { title: "edited" } });
    const back = scripted((c) => (c.body ? applied(c) : json(empty())));
    expect((await syncOnce(indexedDbStorage, back.transport, ME)).status).toBe("ok");
    const sent = back.calls[0].body?.mutations as { seq: number; type: string; title?: string }[];
    expect(sent.map((m) => [m.seq, m.type])).toEqual([
      [1, "item.create"],
      [2, "item.patch"],
    ]);
    expect(sent[0].title).toBe(A);
  });

  it("retries on a server error and keeps the queue", async () => {
    await enqueue(create(A));
    const { transport } = scripted(() => json({ error: "boom" }, 500));
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("retry");
    expect(await readQueue()).toHaveLength(1);
  });

  it("stops on 426 without pulling", async () => {
    const { transport, calls } = scripted(() => json({ minProtocol: 2 }, 426));
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("upgrade");
    expect(calls).toHaveLength(1);
  });

  it("treats a 401 as signed out", async () => {
    const { transport } = scripted(() => json({}, 401));
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("signedOut");
  });

  it("skips records and tombstones of a kind it does not know and still moves the cursor", async () => {
    const { transport } = scripted(() =>
      json({
        ...empty(8),
        records: [bucket, { entity: "label", id: 3, rev: 2, data: { name: "x" } }],
        tombstones: [{ entity: "label", id: "3", rev: 3, bucketId: null, userId: null }],
      })
    );
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("ok");
    expect((await readRecords()).map((r) => r.key)).toEqual(["bucket:1"]);
    expect(await readMeta(META_CURSOR)).toBe(8);
  });

  it("saves that a change was sent before the request goes out", async () => {
    await enqueue(create(A));
    const { transport } = scripted((c) => (c.body ? applied(c) : json(empty())));
    const seen: boolean[] = [];
    const spy: Transport = async (path, init) => {
      if (init?.body) seen.push(...(await readQueue()).map((e) => e.sent));
      return transport(path, init);
    };
    await syncOnce(indexedDbStorage, spy, ME);
    expect(seen).toEqual([true]);
  });

  it("follows pages until there are no more", async () => {
    const { transport, calls } = scripted((c) =>
      c.path.includes("cursor=0")
        ? json({ ...empty(4), more: true, records: [bucket] })
        : json(empty(9))
    );
    await syncOnce(indexedDbStorage, transport, ME);
    expect(calls.map((c) => c.path)).toEqual([
      "/api/v1/sync/pull?cursor=0&limit=500",
      "/api/v1/sync/pull?cursor=4&limit=500",
    ]);
    expect((await readRecords()).map((r) => r.key)).toEqual(["bucket:1"]);
    expect(await readMeta(META_CURSOR)).toBe(9);
  });

  it("downloads again from 0 on a reset", async () => {
    const seed: PullPage = {
      reset: false,
      cursor: 50,
      more: false,
      records: [bucket],
      tombstones: [],
    };
    await applyPullPage(seed, ME, 1);
    await enqueue(create(A));
    const run = scripted((c) => {
      if (c.body) return applied(c);
      return c.path.includes("cursor=50") ? json({ reset: true }) : json(empty(3));
    });
    expect((await syncOnce(indexedDbStorage, run.transport, ME)).status).toBe("ok");
    expect(run.calls.map((c) => c.path).slice(1)).toEqual([
      "/api/v1/sync/pull?cursor=50&limit=500",
      "/api/v1/sync/pull?cursor=0&limit=500",
    ]);
    expect(await readRecords()).toEqual([]);
    expect(await readMeta(META_CURSOR)).toBe(3);
  });

  it("drops the cache but never the queue when the schema changes", async () => {
    await applyPullPage(
      { reset: false, cursor: 5, more: false, records: [bucket], tombstones: [] },
      ME,
      1
    );
    await enqueue(create(A));
    await (async () => {
      const hold = scripted(() => Promise.reject(new TypeError("offline")));
      await syncOnce(indexedDbStorage, hold.transport, ME);
    })();
    const { transport, calls } = scripted((c) => {
      if (c.body) return applied(c);
      return c.path.includes("cursor=5")
        ? json(empty(8, 2))
        : json({ ...empty(8, 2), records: [] });
    });
    expect((await syncOnce(indexedDbStorage, transport, ME)).status).toBe("ok");
    expect(calls.map((c) => c.path).filter((p) => p.includes("pull"))).toEqual([
      "/api/v1/sync/pull?cursor=5&limit=500",
      "/api/v1/sync/pull?cursor=0&limit=500",
    ]);
    expect(await readRecords()).toEqual([]);
    expect(await readMeta(META_SCHEMA)).toBe(2);
  });

  it("starts from nothing when another person signs in on this browser", async () => {
    await applyPullPage(
      { reset: false, cursor: 5, more: false, records: [bucket], tombstones: [] },
      ME,
      1
    );
    await enqueue(create(A));
    const { transport, calls } = scripted(() => json(empty(2)));
    await syncOnce(indexedDbStorage, transport, 2);
    expect(calls.map((c) => c.path)).toEqual(["/api/v1/sync/pull?cursor=0&limit=500"]);
    expect(await readQueue()).toEqual([]);
    expect(await readRecords()).toEqual([]);
  });

  it("splits a long queue into batches of at most 100", async () => {
    for (let i = 0; i < 120; i++) {
      await enqueue(create(`00000000-0000-7000-8000-${String(i).padStart(12, "0")}`));
    }
    const { transport, calls } = scripted((c) => (c.body ? applied(c) : json(empty())));
    await syncOnce(indexedDbStorage, transport, ME);
    const sizes = calls.flatMap((c) => (c.body ? [c.body.mutations.length] : []));
    expect(sizes).toEqual([100, 20]);
  });
});

describe("browserTransport", () => {
  it("sends the protocol version and does not follow redirects", async () => {
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await browserTransport("/api/v1/sync/pull");
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.redirect).toBe("manual");
    expect((init.headers as Record<string, string>)[SYNC_PROTOCOL_HEADER]).toBe("1");
    vi.unstubAllGlobals();
  });

  it("reports a redirect to the login page as a 401", async () => {
    const redirect = new Response(null);
    Object.defineProperty(redirect, "type", { value: "opaqueredirect" });
    vi.stubGlobal("fetch", async () => redirect);
    expect((await browserTransport("/api/v1/sync/pull")).status).toBe(401);
    vi.unstubAllGlobals();
  });
});
