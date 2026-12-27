import { META_DEVICE_ID, META_STORE, QUEUE_STORE, REJECTIONS_STORE } from "./constants";
import { committed, requestResult, withDatabase } from "./store";
import { planEnqueue } from "@heycapy/core/sync/queue";
import type { NewMutation, NewRejection, QueueEntry } from "@heycapy/core/sync/types";

export function enqueue(mutation: NewMutation): Promise<void> {
  return withDatabase((db) => {
    const transaction = db.transaction(QUEUE_STORE, "readwrite");
    const queue = transaction.objectStore(QUEUE_STORE);
    queue.getAll().onsuccess = (event) => {
      const entries = (event.target as IDBRequest<QueueEntry[]>).result;
      const plan = planEnqueue(entries, mutation);
      for (const seq of plan.remove) queue.delete(seq);
      for (const entry of plan.put) queue.put(entry);
      if (plan.add) queue.add({ sent: false, mutation: plan.add });
    };
    return committed(transaction);
  });
}

export function readQueue(): Promise<QueueEntry[]> {
  return withDatabase((db) =>
    requestResult<QueueEntry[]>(db.transaction(QUEUE_STORE).objectStore(QUEUE_STORE).getAll())
  );
}

export function markSent(seqs: number[]): Promise<number[]> {
  return withDatabase((db) => {
    const transaction = db.transaction(QUEUE_STORE, "readwrite");
    const queue = transaction.objectStore(QUEUE_STORE);
    const firstSent: number[] = [];
    for (const seq of seqs) {
      queue.get(seq).onsuccess = (event) => {
        const entry = (event.target as IDBRequest<QueueEntry | undefined>).result;
        if (!entry || entry.sent) return;
        queue.put({ ...entry, sent: true });
        firstSent.push(seq);
      };
    }
    return committed(transaction).then(() => firstSent);
  });
}

// Another tab may have settled them already, then there is nothing left to send under a new id
export function renewDevice(seqs: number[]): Promise<void> {
  return withDatabase((db) => {
    const transaction = db.transaction([QUEUE_STORE, META_STORE], "readwrite");
    transaction.objectStore(QUEUE_STORE).getAllKeys().onsuccess = (event) => {
      const queued = (event.target as IDBRequest<IDBValidKey[]>).result;
      if (!seqs.some((seq) => queued.includes(seq))) return;
      transaction.objectStore(META_STORE).put(crypto.randomUUID(), META_DEVICE_ID);
    };
    return committed(transaction);
  });
}

// What the server answered: the entries leave the queue and the refusals are kept in the same
// transaction, so a refusal is never lost between the two
export function settle(seqs: number[], rejections: NewRejection[]): Promise<void> {
  return withDatabase((db) => {
    const transaction = db.transaction([QUEUE_STORE, REJECTIONS_STORE], "readwrite");
    for (const seq of seqs) transaction.objectStore(QUEUE_STORE).delete(seq);
    for (const rejection of rejections) {
      transaction.objectStore(REJECTIONS_STORE).add({ ...rejection, notified: false });
    }
    return committed(transaction);
  });
}

// Taking back a delete that has not left the device: it is as if it never happened. One that was
// already sent may have been applied, so that one is undone on the server instead
export function cancelUnsentDelete(itemId: string): Promise<boolean> {
  return withDatabase((db) => {
    const transaction = db.transaction(QUEUE_STORE, "readwrite");
    const queue = transaction.objectStore(QUEUE_STORE);
    let cancelled = false;
    queue.getAll().onsuccess = (event) => {
      const entries = (event.target as IDBRequest<QueueEntry[]>).result;
      const pending = entries.find(
        (e) => !e.sent && e.mutation.type === "item.delete" && e.mutation.id === itemId
      );
      if (!pending) return;
      queue.delete(pending.seq);
      cancelled = true;
    };
    return committed(transaction).then(() => cancelled);
  });
}
