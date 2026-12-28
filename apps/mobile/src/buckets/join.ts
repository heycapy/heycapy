import { z } from "zod";
import { normalizeInviteCode } from "@heycapy/core/buckets/invite-code";
import type { ServerCall } from "@/server/useServerCall";

const Joined = z.object({ bucketId: z.number() });

export const joinCall = (code: string): ServerCall<z.infer<typeof Joined>> => ({
  path: "buckets/join",
  method: "POST",
  body: { code: normalizeInviteCode(code) },
  answer: Joined,
});
