import { z } from "zod";
import type { BucketKind, NewBucket } from "@heycapy/core/buckets/new";
import type { ServerCall } from "@/server/useServerCall";

const Made = z.object({ bucketId: z.number() });

export const newBucketCall = ({ name, kind }: NewBucket): ServerCall<z.infer<typeof Made>> => ({
  path: "buckets",
  method: "POST",
  body: { name: name.trim(), kind },
  answer: Made,
});

// Two buckets can't have the same name, however it is written
export function usualName(kind: BucketKind, taken: readonly string[]): string {
  const names = new Set(taken.map((name) => name.trim().toLowerCase()));
  let name: string = kind;
  for (let count = 2; names.has(name); count++) name = `${kind} ${count}`;
  return name;
}
