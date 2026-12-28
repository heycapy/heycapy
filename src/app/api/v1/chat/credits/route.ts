import { getAIStatus } from "@/lib/ai/status";
import { requireV1Session } from "@/lib/auth/v1-session";
import { creditsLeft } from "@/lib/credits";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const { kind } = await getAIStatus(session.userId);
  const credits = kind === "credits" ? creditsLeft(session.userId) : null;
  return Response.json({ credits }, { headers: { "cache-control": "no-store" } });
}
