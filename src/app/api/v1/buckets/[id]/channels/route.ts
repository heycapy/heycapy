import { BucketChannelsPatch } from "@heycapy/core/buckets/settings";
import { getBucketChannels } from "@/lib/buckets/member-channels";
import { saveMemberChannels } from "@/lib/buckets/settings";
import { changed, invalidRequest, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const found = await getBucketChannels(call.userId, call.bucketId);
  if (!found.ok) return changed(found);
  return Response.json(found.channels, { headers: { "cache-control": "no-store" } });
}

export async function PATCH(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const patch = BucketChannelsPatch.safeParse(await request.json().catch(() => null));
  if (!patch.success) return invalidRequest();
  return changed(await saveMemberChannels(call.userId, call.bucketId, patch.data));
}
