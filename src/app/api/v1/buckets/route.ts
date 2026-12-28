import { NewBucket } from "@heycapy/core/buckets/new";
import { requireV1Session } from "@/lib/auth/v1-session";
import { makeBucketOfKind } from "@/lib/buckets/create";
import { invalidRequest } from "@/lib/buckets/v1-call";
import { dataEvents } from "@/lib/events";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const body = NewBucket.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  const { name, kind } = body.data;
  const result = await makeBucketOfKind(session.userId, name, kind);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  dataEvents.emit("refresh", session.userId);
  return Response.json({ bucketId: result.bucketId }, { status: 201 });
}
