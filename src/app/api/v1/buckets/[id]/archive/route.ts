import { setBucketHidden } from "@/lib/buckets/hide";
import { changed, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const hidden = setBucketHidden(call.userId, call.bucketId, { archivedAt: new Date() });
  return changed(hidden ? { ok: true } : { ok: false, error: "Bucket not found" });
}
