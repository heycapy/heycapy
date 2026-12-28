import { z } from "zod";
import { requireV1Session } from "@/lib/auth/v1-session";
import { checkSyncRate } from "@/lib/sync/rate-limit";
import type { ActionResult } from "@/types/result";

export const Id = z.coerce.number().int().positive();

export const invalidRequest = () => Response.json({ error: "Invalid request" }, { status: 400 });

type BucketCall = { userId: number; bucketId: number };

// Who calls and about which bucket. Whether they may do it is up to what they ask for
export async function requireBucketCall(
  request: Request,
  params: Promise<{ id: string }>
): Promise<[BucketCall, null] | [null, Response]> {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return [null, authErr];
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return [null, limited];
  const id = Id.safeParse((await params).id);
  if (!id.success) return [null, invalidRequest()];
  return [{ userId: session.userId, bucketId: id.data }, null];
}

export const changed = (result: ActionResult): Response =>
  result.ok
    ? new Response(null, { status: 204 })
    : Response.json({ error: result.error }, { status: 400 });
