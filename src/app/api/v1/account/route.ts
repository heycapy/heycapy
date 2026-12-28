import { eq } from "drizzle-orm";
import { z } from "zod";
import { AVATAR_PATTERN } from "@heycapy/core/people/avatar";
import { UNSET_TIMEZONE } from "@heycapy/core/timezones";
import { TIMEZONE_MAX_LENGTH } from "@/constants";
import { USERNAME_INPUT_MAX_LENGTH } from "@/lib/account/constants";
import { ownedSharedBuckets } from "@/lib/account/delete";
import { renameSelf } from "@/lib/account/rename";
import { saveAvatar } from "@/lib/account/save-avatar";
import { saveTimezone } from "@/lib/account/save-timezone";
import { usernameAllowance, type UsernameAllowance } from "@/lib/account/username";
import { allowanceLine, canChangeUsername } from "@/lib/account/username-allowance";
import { apiTokenId, signedInDevices } from "@/lib/auth/api-tokens";
import { bearerToken, requireV1Session } from "@/lib/auth/v1-session";
import { invalidRequest } from "@/lib/buckets/v1-call";
import { db } from "@/lib/db";
import { userSettings, users } from "@/lib/db/schema";
import { dataEvents } from "@/lib/events";
import { checkSyncRate } from "@/lib/sync/rate-limit";
import { chosenTimezone } from "@/lib/timezones/list";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.union([
  z.strictObject({ username: z.string().max(USERNAME_INPUT_MAX_LENGTH) }),
  z.strictObject({ avatar: z.string().regex(AVATAR_PATTERN).nullable() }),
  z.strictObject({ timezone: z.string().max(TIMEZONE_MAX_LENGTH) }),
]);

const changesOf = (allowance: UsernameAllowance) => ({
  allowed: canChangeUsername(allowance),
  note: allowanceLine(allowance),
});

export async function GET(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const user = db
    .select({ username: users.username, avatar: users.avatar, timezone: userSettings.timezone })
    .from(users)
    .leftJoin(userSettings, eq(userSettings.userId, users.id))
    .where(eq(users.id, session.userId))
    .get();
  const allowance = await usernameAllowance(session.userId);
  if (!user || !allowance) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const token = bearerToken(request);
  const thisDevice = token ? apiTokenId(db, token) : null;
  return Response.json(
    {
      username: user.username,
      avatar: user.avatar,
      timezone: chosenTimezone(user.timezone ?? UNSET_TIMEZONE),
      // What keeps the account from being deleted
      sharedBuckets: ownedSharedBuckets(db, session.userId),
      changes: changesOf(allowance),
      devices: signedInDevices(db, session.userId).map(({ id, name, lastUsedAt }) => ({
        id,
        name,
        lastUsedAt,
        current: id === thisDevice,
      })),
    },
    { headers: { "cache-control": "no-store" } }
  );
}

export async function PATCH(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  const { userId } = session;

  if ("avatar" in body.data) {
    const avatar = await saveAvatar(userId, body.data.avatar);
    dataEvents.emit("refresh", userId);
    return Response.json({ avatar });
  }
  if ("timezone" in body.data) {
    const saved = await saveTimezone(userId, body.data.timezone);
    if (!saved.ok) return Response.json({ error: saved.error }, { status: 400 });
    dataEvents.emit("refresh", userId);
    return Response.json({ timezone: chosenTimezone(body.data.timezone) });
  }
  const result = await renameSelf(userId, body.data.username);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ username: result.username, changes: changesOf(result.allowance) });
}
