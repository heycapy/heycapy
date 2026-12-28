import { z } from "zod";
import type { NewBucket } from "@heycapy/core/buckets/new";
import type { ServerCall } from "@/server/useServerCall";

const Made = z.object({ bucketId: z.number() });

export const newBucketCall = ({ name, kind }: NewBucket): ServerCall<z.infer<typeof Made>> => ({
  path: "buckets",
  method: "POST",
  body: { name: name.trim(), kind },
  answer: Made,
});
