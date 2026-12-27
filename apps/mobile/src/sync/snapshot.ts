import type { QueueEntry, StoredRecord } from "@heycapy/core/sync/types";
import type { WireReminderSettings } from "@heycapy/core/sync/wire";
import type { PhoneStorage, Refusal } from "./storage";

export type Snapshot = {
  // Whether this person's data has reached the phone at all: without it an empty list says nothing
  downloaded: boolean;
  records: StoredRecord[];
  queue: QueueEntry[];
  refusals: Refusal[];
  reminderSettings: WireReminderSettings | undefined;
  readAt: Date;
};

// What the screens show. Another person's rows can still be here until the first sync clears them
export async function readSnapshot(storage: PhoneStorage, userId: number): Promise<Snapshot> {
  const readAt = new Date();
  if ((await storage.owner()) !== userId) {
    return {
      downloaded: false,
      records: [],
      queue: [],
      refusals: [],
      reminderSettings: undefined,
      readAt,
    };
  }
  const [cursor, records, queue, refusals, reminderSettings] = await Promise.all([
    storage.cursor(),
    storage.records(),
    storage.queue(),
    storage.rejections(),
    storage.reminderSettings(),
  ]);
  return { downloaded: cursor > 0, records, queue, refusals, reminderSettings, readAt };
}

// During a round a change leaves the queue before its row comes back from the server. Until the
// round ends it stays on screen, or a ticked item would untick for a moment
export function keepSettled(shown: Snapshot, read: Snapshot): Snapshot {
  const bySeq = new Map([...shown.queue, ...read.queue].map((entry) => [entry.seq, entry]));
  return { ...read, queue: [...bySeq.values()].sort((a, b) => a.seq - b.seq) };
}
