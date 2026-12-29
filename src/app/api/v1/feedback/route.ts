import { AppFeedback } from "@heycapy/core/feedback";
import { requireV1Session } from "@/lib/auth/v1-session";
import { changed, invalidRequest } from "@/lib/buckets/v1-call";
import { sendUserFeedback } from "@/lib/feedback-from-user";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const body = AppFeedback.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  const { message, app, phone } = body.data;
  return changed(
    await sendUserFeedback(session.userId, message, [`app: ${app}`, `phone: ${phone}`])
  );
}
