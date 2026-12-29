import { eq } from "drizzle-orm";
import { FEEDBACK_LIMIT_PER_USER } from "@/constants";
import { memberName } from "@/lib/buckets/member-name";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { allowFeedback, sendFeedback, sendFeedbackThanks } from "@/lib/feedback";
import { recordSystemError } from "@/lib/system-errors";
import type { ActionResult } from "@/types/result";
import packageJson from "../../package.json";

const SEND_FAILED = "Couldn't send it. Try again in a moment.";

// `details`: where it was written, a line each
export async function sendUserFeedback(
  userId: number,
  message: string,
  details: string[]
): Promise<ActionResult> {
  if (!allowFeedback([{ key: `user:${userId}`, max: FEEDBACK_LIMIT_PER_USER }])) {
    return { ok: false, error: "That's a lot of feedback at once. Try again in an hour." };
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { email: true, username: true },
  });
  if (!user) return { ok: false, error: SEND_FAILED };

  const build = process.env.NEXT_DEPLOYMENT_ID ?? "local";
  const text = [
    message,
    "",
    `— ${memberName(user)} (${user.email})`,
    ...details,
    `version: ${packageJson.version} · build ${build}`,
  ].join("\n");

  try {
    const result = await sendFeedback({ text, replyTo: user.email });
    if (result.ok) {
      await sendFeedbackThanks(user.email, message, userId);
      return { ok: true };
    }
    if (result.reason === "not_configured") {
      return { ok: false, error: "Feedback isn't set up on this server" };
    }
    recordSystemError("feedback", result.error ?? "send failed", { userId });
  } catch (err) {
    recordSystemError("feedback", "send threw", { userId, err });
  }
  return { ok: false, error: SEND_FAILED };
}
