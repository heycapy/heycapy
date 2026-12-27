import { PULL_DEFAULT_LIMIT } from "./constants";
import { nextBatch } from "./queue";
import { rejectionTitle } from "./rejections";
import type { PushResult } from "./protocol";
import type { SyncStorage, Transport } from "./ports";
import type { NewMutation } from "./types";
import type { PullPage } from "./wire";

export type Rejection = { mutation: NewMutation; reason: string };

export type SyncOutcome =
  | { status: "ok"; rejected: Rejection[] }
  | { status: "retry"; rejected: Rejection[] }
  | { status: "upgrade"; rejected: Rejection[] }
  | { status: "signedOut"; rejected: Rejection[] };

type Failure = Exclude<SyncOutcome["status"], "ok">;

class Stop extends Error {
  constructor(readonly status: Failure) {
    super(status);
  }
}

async function call(transport: Transport, path: string, init?: Parameters<Transport>[1]) {
  let response: Awaited<ReturnType<Transport>>;
  try {
    response = await transport(path, init);
  } catch {
    throw new Stop("retry");
  }
  if (response.status === 401) throw new Stop("signedOut");
  if (response.status === 426) throw new Stop("upgrade");
  // Anything else unexpected keeps the queue and tries again later: a change is never dropped
  // because a call failed
  if (response.status < 200 || response.status > 299) throw new Stop("retry");
  try {
    return await response.json();
  } catch {
    throw new Stop("retry");
  }
}

// A cache and a queue belong to one person: another account on this device starts from nothing
async function ownedBy(storage: SyncStorage, userId: number) {
  const owner = await storage.owner();
  if (owner === undefined || owner === userId) return;
  await storage.wipe();
}

async function push(storage: SyncStorage, transport: Transport, rejected: Rejection[]) {
  for (;;) {
    const deviceId = await storage.deviceId();
    const batch = nextBatch(await storage.queue());
    if (batch.length === 0) return;
    const firstSent = new Set(await storage.markSent(batch.map((e) => e.seq)));

    const body = await call(transport, "/api/v1/sync/push", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        deviceId,
        mutations: batch.map((e) => ({ ...e.mutation, seq: e.seq })),
      }),
    });
    const results = (body as { results?: PushResult[] } | null)?.results;
    if (!Array.isArray(results)) throw new Stop("retry");

    const bySeq = new Map(batch.map((e) => [e.seq, e]));
    const done: number[] = [];
    const refused: Rejection[] = [];
    // The server can't have a change that was never sent: this copy of the database is older than
    // what the device sent since (restored from a backup), and its numbers were used before
    const misnumbered: number[] = [];
    for (const r of results) {
      const entry = bySeq.get(r.seq);
      if (!entry) continue;
      if (r.result === "duplicate" && firstSent.has(r.seq)) {
        misnumbered.push(r.seq);
        continue;
      }
      done.push(r.seq);
      if (r.result === "rejected") refused.push({ mutation: entry.mutation, reason: r.reason });
    }
    if (done.length === 0 && misnumbered.length === 0) throw new Stop("retry");
    const records = refused.length > 0 ? await storage.records() : [];
    await storage.settle(
      done,
      refused.map((r) => ({ ...r, title: rejectionTitle(records, r.mutation) }))
    );
    rejected.push(...refused);
    if (misnumbered.length > 0) await storage.renewDevice(misnumbered);
  }
}

type PullBody = { reset: true } | (PullPage & { schema: number });

async function pull(storage: SyncStorage, transport: Transport, userId: number) {
  for (;;) {
    const cursor = await storage.cursor();
    const body = (await call(
      transport,
      `/api/v1/sync/pull?cursor=${cursor}&limit=${PULL_DEFAULT_LIMIT}`
    )) as PullBody;

    if (body.reset) {
      // Never from a cursor of 0: the server only resets a cursor it can't serve
      await storage.resetRecords();
      continue;
    }
    const saved = await storage.schema();
    if (saved !== undefined && saved !== body.schema) {
      await storage.resetRecords(body.schema);
      continue;
    }
    await storage.applyPage(body, userId, body.schema);
    if (!body.more) return;
  }
}

// One round: send what is queued, then bring in what changed. Meant to run in one place at a time
export async function syncOnce(
  storage: SyncStorage,
  transport: Transport,
  userId: number
): Promise<SyncOutcome> {
  const rejected: Rejection[] = [];
  try {
    await ownedBy(storage, userId);
    await push(storage, transport, rejected);
    await pull(storage, transport, userId);
    return { status: "ok", rejected };
  } catch (error) {
    if (error instanceof Stop) return { status: error.status, rejected };
    throw error;
  }
}
