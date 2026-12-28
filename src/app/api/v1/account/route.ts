import { eq } from "drizzle-orm";
import { z } from "zod";
import { USERNAME_INPUT_MAX_LENGTH } from "@/lib/account/constants";
import { renameSelf } from "@/lib/account/rename";
import { usernameAllowance, type UsernameAllowance } from "@/lib/account/username";
import { allowanceLine, canChangeUsername } from "@/lib/account/username-allowance";
import { apiTokenId, signedInDevices } from "@/lib/auth/api-tokens";
import { bearerToken, requireV1Session } from "@/lib/auth/v1-session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.strictObject({ username: z.string().max(USERNAME_INPUT_MAX_LENGTH) });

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
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, session.userId))
    .get();
  const allowance = await usernameAllowance(session.userId);
  if (!user || !allowance) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const token = bearerToken(request);
  const thisDevice = token ? apiTokenId(db, token) : null;
  return Response.json(
    {
      username: user.username,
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
  if (!body.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const result = await renameSelf(session.userId, body.data.username);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ username: result.username, changes: changesOf(result.allowance) });
}
