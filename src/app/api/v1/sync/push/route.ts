import { db } from "@/lib/db";
import { requireV1Session } from "@/lib/auth/v1-session";
import { PushEnvelope } from "@heycapy/core/sync/protocol";
import { applyPush } from "@/lib/sync/push";
import { checkSyncRate } from "@/lib/sync/rate-limit";
import { checkProtocol } from "@/lib/sync/version";
import { PUSH_MAX_BYTES } from "@heycapy/core/sync/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("push", session.userId);
  if (limited) return limited;
  const gate = checkProtocol(request);
  if (gate) return gate;

  const text = await request.text();
  if (text.length > PUSH_MAX_BYTES) return Response.json({ error: "Too large" }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const envelope = PushEnvelope.safeParse(body);
  if (!envelope.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const { deviceId, mutations } = envelope.data;
  if (mutations.some((m, i) => i > 0 && m.seq <= mutations[i - 1].seq)) {
    return Response.json({ error: "Changes must be in order" }, { status: 400 });
  }

  const results = applyPush(db, session.userId, deviceId, mutations);
  return Response.json({ results });
}
