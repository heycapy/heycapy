import { publicAppUrl } from "@/lib/app-url";
import { BUCKET_MEMBERS_MAX } from "@/lib/buckets/constants";
import { createInvite, listOpenInvites } from "@/lib/buckets/invites";
import { requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const NOT_STORED = { headers: { "cache-control": "no-store" } };

export async function GET(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const invites = await listOpenInvites(call.userId, call.bucketId);
  return Response.json(
    {
      invites: invites.map(({ id, expiresAt }) => ({ id, expiresAt })),
      membersMax: BUCKET_MEMBERS_MAX,
    },
    NOT_STORED
  );
}

export async function POST(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const invite = await createInvite(call.userId, call.bucketId);
  if (!invite.ok) return Response.json({ error: invite.error }, { status: 400 });
  return Response.json({ code: invite.code, appUrl: publicAppUrl() }, NOT_STORED);
}
