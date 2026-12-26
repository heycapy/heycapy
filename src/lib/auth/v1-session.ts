import { db } from "@/lib/db";
import { verifyApiToken } from "./api-tokens";
import { getSession, type SessionPayload } from "./session";

export function bearerToken(request: Request): string | null {
  return /^Bearer +(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
}

// /api/v1 is called by the web app with its cookie and by native apps with their token. A request
// that brings an Authorization header is judged by that alone, never by a cookie sent along with it
export async function requireV1Session(
  request: Request
): Promise<[SessionPayload, null] | [null, Response]> {
  let session: SessionPayload | null;
  if (request.headers.has("authorization")) {
    const token = bearerToken(request);
    session = token ? verifyApiToken(db, token) : null;
  } else {
    session = await getSession();
  }
  if (!session) return [null, Response.json({ error: "Unauthorized" }, { status: 401 })];
  return [session, null];
}
