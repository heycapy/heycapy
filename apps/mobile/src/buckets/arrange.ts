import { z } from "zod";
import { placedAfter } from "@heycapy/core/items/place";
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

// The moves that turn one order into another, without those that change nothing
export function placesFor(from: string[], to: string[]): { id: string; after: string | null }[] {
  let now = from;
  return to.flatMap((id, i) => {
    const after = to[i - 1] ?? null;
    if ((now[now.indexOf(id) - 1] ?? null) === after) return [];
    now = placedAfter(now, id, after);
    return [{ id, after }];
  });
}

export const bucketOrderCall = (ids: number[]): ServerCall<undefined> => ({
  path: "buckets/order",
  method: "PUT",
  body: { ids },
  answer: z.undefined(),
});
