import { z } from "zod";
import type { ServerCall } from "@/server/useServerCall";

// The order being dragged into, with what came or went on another device meanwhile
export function arranged<Id>(ids: Id[], dragged: Id[] | undefined): Id[] {
  if (!dragged) return ids;
  const kept = dragged.filter((id) => ids.includes(id));
  return [...kept, ...ids.filter((id) => !kept.includes(id))];
}

export function movedTo<Id>(ids: Id[], id: Id, to: number): Id[] {
  const others = ids.filter((each) => each !== id);
  return [...others.slice(0, to), id, ...others.slice(to)];
}

export const bucketOrderCall = (ids: number[]): ServerCall<undefined> => ({
  path: "buckets/order",
  method: "PUT",
  body: { ids },
  answer: z.undefined(),
});
