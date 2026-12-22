import type { PullRecord } from "./wire";
import type { Mutation } from "./protocol";

export type StoredRecord = PullRecord & { key: string; bucketId: number | null };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type NewMutation = DistributiveOmit<Mutation, "seq">;

// `seq` is the key the database hands out; `sent` is set before a batch goes out, because the
// server may have applied it even when the answer never arrived
export type QueueEntry = { seq: number; sent: boolean; mutation: NewMutation };

// A change the server refused: kept until the person dismisses it, and a tab toasts it once
export type StoredRejection = {
  id: number;
  mutation: NewMutation;
  reason: string;
  title: string | null;
  notified: boolean;
};

export type NewRejection = Omit<StoredRejection, "id" | "notified">;
