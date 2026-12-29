import { z } from "zod";
import { eq } from "drizzle-orm";
import { DEFAULT_LOOK } from "@/constants";
import { db } from "@/lib/db";
import { users, userSettings } from "@/lib/db/schema";
import { seed } from "@/lib/db/seed";
import { assignUsername } from "@/lib/account/username";
import { LATEST_RELEASE } from "@/lib/whats-new/constants";
import { createStarterBucket, getsFirstRun } from "@/lib/guide/starter-bucket";
import { sendEmail } from "@/lib/notifications/email";
import { codesShownOnScreen, createOtp, verifyOtp } from "./otp";
import { buildOtpEmail } from "./otpEmail";
import {
  allowCodeSend,
  isCodeEntryLocked,
  recordCodeFailure,
  recordCodeSuccess,
} from "./rate-limit";
import { isReviewEmail, signInEmail } from "./review-login";

const EmailSchema = z.email();

export type LoginRefusal = {
  ok: false;
  reason: "invalid" | "limited" | "wrongCode" | "failed";
  error: string;
};

export type SendCodeResult = { ok: true; devCode?: string } | LoginRefusal;

export type VerifyCodeResult =
  { ok: true; user: { id: number; email: string }; starterBucketId?: number } | LoginRefusal;

export async function sendLoginCode(typedEmail: string): Promise<SendCodeResult> {
  const email = signInEmail(typedEmail);
  if (!EmailSchema.safeParse(email).success) {
    return { ok: false, reason: "invalid", error: "Enter a valid email address." };
  }
  if (isReviewEmail(email)) return { ok: true };

  const isDev = codesShownOnScreen();

  if (!(await allowCodeSend(email))) {
    return { ok: false, reason: "limited", error: "Too many attempts. Try again in 5 minutes." };
  }

  const code = await createOtp(email);

  if (isDev) {
    process.stderr.write(`[heycapy] OTP for ${email}: ${code}\n`);
    return { ok: true, devCode: code };
  }

  try {
    const emailPayload = await buildOtpEmail(code);
    await sendEmail({ to: email, ...emailPayload });
  } catch {
    return { ok: false, reason: "failed", error: "Failed to send code. Please try again." };
  }

  return { ok: true };
}

// A right code proves the email: the person is found, or made on first sign in
export async function verifyLoginCode(typedEmail: string, code: string): Promise<VerifyCodeResult> {
  const email = signInEmail(typedEmail);
  if (!EmailSchema.safeParse(email).success) {
    return { ok: false, reason: "invalid", error: "Invalid request." };
  }

  if (await isCodeEntryLocked(email)) {
    return {
      ok: false,
      reason: "limited",
      error: "Too many failed attempts. Try again in 15 minutes.",
    };
  }

  if (!(await verifyOtp(email, code))) {
    await recordCodeFailure(email);
    return { ok: false, reason: "wrongCode", error: "Invalid or expired code. Try again." };
  }

  await recordCodeSuccess(email);

  let user = await db.query.users.findFirst({ where: eq(users.email, email) });
  let starterBucketId: number | undefined;

  if (!user) {
    const firstRun = getsFirstRun(email);
    const [created] = await db
      .insert(users)
      .values({
        email,
        lastSeenRelease: LATEST_RELEASE,
        guideSeen: !firstRun,
        lookPicked: !firstRun,
      })
      .returning();
    user = created;
    await db.insert(userSettings).values({
      userId: user.id,
      ...(firstRun && { look: DEFAULT_LOOK }),
    });
    await assignUsername(user.id);
    await seed(user.id);
    if (firstRun) {
      starterBucketId = await createStarterBucket(user.id, user.createdAt);
    }
  }

  return {
    ok: true,
    user: { id: user.id, email: user.email },
    ...(starterBucketId !== undefined && { starterBucketId }),
  };
}
