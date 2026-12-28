import { z } from "zod";
import { deleteWithCode, sendDeletionCode } from "@/lib/account/deletion";
import { requireV1Session } from "@/lib/auth/v1-session";
import { changed, invalidRequest } from "@/lib/buckets/v1-call";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.strictObject({ code: z.string().min(1).max(20).optional() });

// Without a code it sends one, with it the account is deleted
export async function POST(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  if (body.data.code) return changed(await deleteWithCode(session, body.data.code));

  const sent = await sendDeletionCode(session);
  if (!sent.ok) return Response.json({ error: sent.error }, { status: 400 });
  return Response.json(sent.devCode ? { devCode: sent.devCode } : {});
}
