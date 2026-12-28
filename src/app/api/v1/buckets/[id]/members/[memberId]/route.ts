import { removeMemberNow } from "@/lib/buckets/membership";
import { changed, Id, invalidRequest, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; memberId: string }> };

export async function DELETE(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const member = Id.safeParse((await params).memberId);
  if (!member.success) return invalidRequest();
  return changed(removeMemberNow(call.userId, call.bucketId, member.data));
}
