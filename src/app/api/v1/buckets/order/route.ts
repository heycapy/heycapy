import { z } from "zod";
import { requireV1Session } from "@/lib/auth/v1-session";
import { BucketOrder, orderBuckets } from "@/lib/buckets/order";
import { invalidRequest } from "@/lib/buckets/v1-call";
import { dataEvents } from "@/lib/events";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Order = z.strictObject({ ids: BucketOrder });

export async function PUT(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;
  const order = Order.safeParse(await request.json().catch(() => null));
  if (!order.success) return invalidRequest();
  orderBuckets(session.userId, order.data.ids);
  dataEvents.emit("refresh", session.userId);
  return new Response(null, { status: 204 });
}
