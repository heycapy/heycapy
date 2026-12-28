import { changed, requireBucketCall } from "@/lib/buckets/v1-call";
import { getWebhookKey, newWebhookKey } from "@/lib/buckets/webhook-key";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const answer = (result: Awaited<ReturnType<typeof getWebhookKey>>) =>
  result.ok
    ? Response.json({ key: result.key }, { headers: { "cache-control": "no-store" } })
    : changed(result);

export async function GET(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  return answer(await getWebhookKey(call.userId, call.bucketId));
}

// Makes a new key, the one before stops working
export async function POST(request: Request, { params }: Context) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  return answer(await newWebhookKey(call.userId, call.bucketId));
}
