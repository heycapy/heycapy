import { z } from "zod";
import { requireV1Session } from "@/lib/auth/v1-session";
import { joinBucket } from "@/lib/buckets/join";
import { invalidRequest } from "@/lib/buckets/v1-call";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.strictObject({ code: z.string() });

export async function POST(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  const result = await joinBucket(session.userId, body.data.code);
  return result.ok
    ? Response.json({ bucketId: result.bucketId })
    : Response.json({ error: result.error }, { status: 400 });
}
