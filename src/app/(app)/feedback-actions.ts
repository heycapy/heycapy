"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { FeedbackMessage } from "@heycapy/core/feedback";
import { FEEDBACK_PAGE_MAX_LENGTH } from "@/constants";
import { sendUserFeedback } from "@/lib/feedback-from-user";
import type { ActionResult } from "@/types/result";
import { requireSession } from "./action-helpers";

const FeedbackInput = z.object({
  message: FeedbackMessage,
  page: z.string().max(FEEDBACK_PAGE_MAX_LENGTH),
});

export async function sendFeedbackAction(message: string, page: string): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = FeedbackInput.safeParse({ message, page });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const browser = (await headers()).get("user-agent") ?? "unknown";
  return sendUserFeedback(session.userId, parsed.data.message, [
    `page: ${parsed.data.page}`,
    `browser: ${browser}`,
  ]);
}
