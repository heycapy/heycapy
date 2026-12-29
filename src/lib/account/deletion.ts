import { memberBucketIds } from "@/lib/buckets/access";
import { codesShownOnScreen, createOtp, verifyOtp } from "@/lib/auth/otp";
import { buildOtpEmail } from "@/lib/auth/otpEmail";
import {
  allowCodeSend,
  isCodeEntryLocked,
  recordCodeFailure,
  recordCodeSuccess,
} from "@/lib/auth/rate-limit";
import { isReviewEmail } from "@/lib/auth/review-login";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/notifications/email";
import { refreshBucketReminders } from "@/lib/reminders/refresh";
import type { ActionResult } from "@/types/result";
import { deleteAccount, ownedSharedBuckets, type SharedBucket } from "./delete";

type Person = { userId: number; email: string };

function sharedBucketsError(shared: SharedBucket[]): string {
  const names = shared.map((bucket) => bucket.name).join(", ");
  return `You own shared buckets (${names}). Delete them or remove their members first.`;
}

export async function sendDeletionCode({
  userId,
  email,
}: Person): Promise<ActionResult<{ devCode?: string }>> {
  const shared = ownedSharedBuckets(db, userId);
  if (shared.length > 0) return { ok: false, error: sharedBucketsError(shared) };
  if (isReviewEmail(email)) return { ok: true };
  if (!(await allowCodeSend(email))) {
    return { ok: false, error: "Too many codes sent. Try again in 5 minutes." };
  }

  const code = await createOtp(email);
  if (codesShownOnScreen()) return { ok: true, devCode: code };
  try {
    await sendEmail({ to: email, ...(await buildOtpEmail(code, "delete-account")) });
  } catch {
    return { ok: false, error: "Couldn't send the code. Try again." };
  }
  return { ok: true };
}

// Needs a fresh code from the account's inbox, being signed in isn't enough
export async function deleteWithCode(
  { userId, email }: Person,
  code: string
): Promise<ActionResult> {
  const shared = ownedSharedBuckets(db, userId);
  if (shared.length > 0) return { ok: false, error: sharedBucketsError(shared) };
  if (await isCodeEntryLocked(email)) {
    return { ok: false, error: "Too many wrong codes. Try again in 15 minutes." };
  }
  if (!(await verifyOtp(email, code.trim()))) {
    await recordCodeFailure(email);
    return { ok: false, error: "Wrong or expired code." };
  }
  await recordCodeSuccess(email);

  const joined = await memberBucketIds(userId);
  const stillShared = deleteAccount(userId, email);
  if (stillShared.length > 0) return { ok: false, error: sharedBucketsError(stillShared) };
  for (const { id } of joined) refreshBucketReminders(db, id);
  return { ok: true };
}
