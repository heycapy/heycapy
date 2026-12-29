import { z } from "zod";
import { REPORT_MAX_LENGTH, type AnswerReport } from "@heycapy/core/feedback";
import type { ServerCall } from "@/server/useServerCall";
import { sentFrom } from "@/settings/feedback";

export const reportCall = (question: string, answer: string): ServerCall<undefined> => ({
  path: "chat/report",
  method: "POST",
  body: {
    question: question.slice(0, REPORT_MAX_LENGTH),
    answer: answer.slice(0, REPORT_MAX_LENGTH),
    ...sentFrom(),
  } satisfies AnswerReport,
  answer: z.undefined(),
});
