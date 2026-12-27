import { z } from "zod";
import { db } from "@/lib/db";
import { requireV1Session } from "@/lib/auth/v1-session";
import { pull } from "@/lib/sync/pull";
import { checkSyncRate } from "@/lib/sync/rate-limit";
import { checkProtocol, syncVersions } from "@/lib/sync/version";
import { PULL_DEFAULT_LIMIT, PULL_MAX_LIMIT } from "@heycapy/core/sync/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Query = z.object({
  cursor: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(PULL_MAX_LIMIT).default(PULL_DEFAULT_LIMIT),
});

export async function GET(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("pull", session.userId);
  if (limited) return limited;
  const gate = checkProtocol(request);
  if (gate) return gate;

  const query = Query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const result = pull(db, session.userId, query.data.cursor, query.data.limit);
  return Response.json({ ...syncVersions, ...result });
}
