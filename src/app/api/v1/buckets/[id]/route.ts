import { z } from "zod";
import { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { requireV1Session } from "@/lib/auth/v1-session";
import { patchBucketSettings } from "@/lib/buckets/patch-settings";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BucketId = z.coerce.number().int().positive();

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const id = BucketId.safeParse((await params).id);
  const patch = BucketSettingsPatch.safeParse(await request.json().catch(() => null));
  if (!id.success || !patch.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const result = await patchBucketSettings(session.userId, id.data, patch.data);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return new Response(null, { status: 204 });
}
