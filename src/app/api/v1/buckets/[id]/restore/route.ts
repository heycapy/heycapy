import { restoreBucket } from "@/lib/buckets/restore";
import { changed, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  return changed(
    await restoreBucket(call.userId, call.bucketId, { archivedAt: null, deletedAt: null })
  );
}
