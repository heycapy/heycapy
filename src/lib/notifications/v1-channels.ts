import { z } from "zod";
import { requireV1Session } from "@/lib/auth/v1-session";
import { checkSyncRate } from "@/lib/sync/rate-limit";
import type { ActionResult } from "@/types/result";
import { getChannelSetup } from "./channel-setup";

export const AppId = z.coerce.number().int().positive();
export const invalidRequest = () => Response.json({ error: "Invalid request" }, { status: 400 });
const refused = (error: string) => Response.json({ error }, { status: 400 });
export const NO_STORE = { headers: { "cache-control": "no-store" } };

export async function requireSettingsCall(
  request: Request
): Promise<[number, null] | [null, Response]> {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return [null, authErr];
  const limited = checkSyncRate("settings", session.userId);
  return limited ? [null, limited] : [session.userId, null];
}

export const done = (result: ActionResult): Response =>
  result.ok ? new Response(null, { status: 204 }) : refused(result.error);

// Every change answers with all of it, so the app never shows a guess
export async function withSetup(userId: number, result: ActionResult): Promise<Response> {
  if (!result.ok) return refused(result.error);
  const now = await getChannelSetup(userId);
  return now.ok ? Response.json(now.setup, NO_STORE) : refused(now.error);
}
