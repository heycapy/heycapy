import { leaveBucketNow } from "@/lib/buckets/membership";
import { changed, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  return changed(leaveBucketNow(call.userId, call.bucketId));
}
