"use server";

import type { ActionResult } from "@/types/result";
import { createSession } from "@/lib/auth/session";
import { sendLoginCode, verifyLoginCode } from "@/lib/auth/login";

type SendOtpResult = ActionResult<{ devCode?: string }>;
type VerifyOtpResult = ActionResult<{ starterBucketId?: number }>;

export async function sendOtpAction(email: string): Promise<SendOtpResult> {
  const result = await sendLoginCode(email);
  return result.ok ? result : { ok: false, error: result.error };
}

export async function verifyOtpAction(email: string, code: string): Promise<VerifyOtpResult> {
  const result = await verifyLoginCode(email, code);
  if (!result.ok) return { ok: false, error: result.error };

  await createSession({ userId: result.user.id, email: result.user.email });
  return {
    ok: true,
    ...(result.starterBucketId !== undefined && { starterBucketId: result.starterBucketId }),
  };
}
