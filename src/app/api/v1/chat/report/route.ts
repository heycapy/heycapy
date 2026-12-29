import { AnswerReport } from "@heycapy/core/feedback";
import { requireV1Session } from "@/lib/auth/v1-session";
import { changed, invalidRequest } from "@/lib/buckets/v1-call";
import { sendAnswerReport } from "@/lib/feedback-from-user";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const body = AnswerReport.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  return changed(await sendAnswerReport(session.userId, body.data));
}
