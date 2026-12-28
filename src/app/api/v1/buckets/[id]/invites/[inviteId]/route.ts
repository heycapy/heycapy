import { INVITE_GONE } from "@/lib/buckets/constants";
import { revokeInvite } from "@/lib/buckets/invites";
import { changed, Id, invalidRequest, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; inviteId: string }> };

export async function DELETE(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const invite = Id.safeParse((await params).inviteId);
  if (!invite.success) return invalidRequest();
  const revoked = await revokeInvite(call.userId, invite.data);
  return changed(revoked ? { ok: true } : { ok: false, error: INVITE_GONE });
}
