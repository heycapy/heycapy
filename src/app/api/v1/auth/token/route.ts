import { z } from "zod";
import { db } from "@/lib/db";
import { issueApiToken, revokeApiToken } from "@/lib/auth/api-tokens";
import { DEVICE_NAME_MAX_LENGTH } from "@heycapy/core/auth/constants";
import { OTP_VERIFY_LOCKOUT_MS } from "@/lib/auth/constants";
import { verifyLoginCode } from "@/lib/auth/login";
import { refusalResponse } from "@/lib/auth/refusal-response";
import { bearerToken, requireV1Session } from "@/lib/auth/v1-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  email: z.email(),
  code: z.string().min(1),
  deviceName: z.string().trim().min(1).max(DEVICE_NAME_MAX_LENGTH),
});

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const result = await verifyLoginCode(body.data.email, body.data.code);
  if (!result.ok) return refusalResponse(result, OTP_VERIFY_LOCKOUT_MS);

  const token = issueApiToken(db, result.user.id, body.data.deviceName);
  return Response.json(
    { token, user: result.user },
    { status: 201, headers: { "cache-control": "no-store" } }
  );
}

// Signs this device out
export async function DELETE(request: Request) {
  const token = bearerToken(request);
  if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  revokeApiToken(db, session.userId, token);
  return new Response(null, { status: 204 });
}
