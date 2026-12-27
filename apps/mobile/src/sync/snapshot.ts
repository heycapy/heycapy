import type { SyncStorage } from "@heycapy/core/sync/ports";
import type { QueueEntry, StoredRecord } from "@heycapy/core/sync/types";

export type Snapshot = {
  // Whether this person's data has reached the phone at all: without it an empty list says nothing
  downloaded: boolean;
  records: StoredRecord[];
  queue: QueueEntry[];
  readAt: Date;
};

// What the screens show. Another person's rows can still be here until the first sync clears them
export async function readSnapshot(storage: SyncStorage, userId: number): Promise<Snapshot> {
  const readAt = new Date();
  if ((await storage.owner()) !== userId) {
    return { downloaded: false, records: [], queue: [], readAt };
  }
  const [cursor, records, queue] = await Promise.all([
    storage.cursor(),
    storage.records(),
    storage.queue(),
  ]);
  return { downloaded: cursor > 0, records, queue, readAt };
}
