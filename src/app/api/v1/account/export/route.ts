import { buildAccountExport } from "@/lib/account/export";
import { requireV1Session } from "@/lib/auth/v1-session";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;
  return Response.json(await buildAccountExport(session.userId), {
    headers: { "cache-control": "no-store" },
  });
}
