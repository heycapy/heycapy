import { z } from "zod";
import { OTP_SEND_WINDOW_MS } from "@/lib/auth/constants";
import { sendLoginCode } from "@/lib/auth/login";
import { refusalResponse } from "@/lib/auth/refusal-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ email: z.email() });

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const result = await sendLoginCode(body.data.email);
  if (!result.ok) return refusalResponse(result, OTP_SEND_WINDOW_MS);
  return Response.json(result.devCode ? { devCode: result.devCode } : {});
}
