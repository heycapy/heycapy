import { z } from "zod";
import { signOutDevice } from "@/lib/auth/api-tokens";
import { requireV1Session } from "@/lib/auth/v1-session";
import { db } from "@/lib/db";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DeviceId = z.coerce.number().int().positive();

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const id = DeviceId.safeParse((await params).id);
  if (!id.success) return Response.json({ error: "Invalid device" }, { status: 400 });
  signOutDevice(db, session.userId, id.data);
  return new Response(null, { status: 204 });
}
