import { z } from "zod";
import { transferOwnershipNow } from "@/lib/buckets/membership";
import { changed, invalidRequest, requireBucketCall } from "@/lib/buckets/v1-call";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.strictObject({ userId: z.number().int().positive() });

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [call, refused] = await requireBucketCall(request, params);
  if (refused) return refused;
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  return changed(transferOwnershipNow(call.userId, call.bucketId, body.data.userId));
}
