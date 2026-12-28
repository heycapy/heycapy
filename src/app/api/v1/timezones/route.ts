import { requireV1Session } from "@/lib/auth/v1-session";
import { checkSyncRate } from "@/lib/sync/rate-limit";
import { chosenTimezone, listTimezones } from "@/lib/timezones/list";
import { isKnownTimezone } from "@/lib/timezones/valid";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ?here= is the clock the phone is on, by the name the phone has for it
export async function GET(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const here = new URL(request.url).searchParams.get("here") ?? "";
  return Response.json({
    timezones: listTimezones(),
    here: isKnownTimezone(here) ? (chosenTimezone(here)?.id ?? null) : null,
  });
}
