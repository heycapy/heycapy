import { eq } from "drizzle-orm";
import { publicAppUrl } from "@/lib/app-url";
import { availablePacks } from "@/lib/billing/dodo";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { isE2ETestMode } from "@/lib/e2e";
import { buildOutOfCreditsEmail } from "@/lib/email/outOfCredits";
import { sendEmail } from "@/lib/notifications/email";
import { recordSystemError } from "@/lib/system-errors";
import { tookLastCredit } from ".";

// Never throws: the answer is already there, only the email is missing
export async function emailIfCreditsRanOut(userId: number, holdId: number): Promise<void> {
  if (isE2ETestMode()) return;
  try {
    if (!tookLastCredit(holdId)) return;
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: { email: true },
    });
    const appUrl = publicAppUrl();
    if (!user || !appUrl || availablePacks(user.email).length === 0) return;
    await sendEmail({ to: user.email, ...buildOutOfCreditsEmail(appUrl) });
  } catch (err) {
    recordSystemError("credits", "out of credits email failed", { level: "warning", userId, err });
  }
}
