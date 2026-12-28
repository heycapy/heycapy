import { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { setBucketHidden } from "@/lib/buckets/hide";
import { patchBucketSettings } from "@/lib/buckets/patch-settings";
import { changed, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const patch = BucketSettingsPatch.safeParse(await request.json().catch(() => null));
  if (!patch.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  return changed(await patchBucketSettings(call.userId, call.bucketId, patch.data));
}

export async function DELETE(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const hidden = setBucketHidden(call.userId, call.bucketId, { deletedAt: new Date() });
  return changed(hidden ? { ok: true } : { ok: false, error: "Bucket not found" });
}
