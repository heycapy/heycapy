import { z } from "zod";

export const FEEDBACK_MAX_LENGTH = 1000;
export const REPORT_MAX_LENGTH = 10_000;

export const FeedbackMessage = z
  .string()
  .trim()
  .min(1, "Write something first")
  .max(FEEDBACK_MAX_LENGTH, "Message is too long");

// From the phone app, with what helps to find the problem
const SentFrom = z.strictObject({
  app: z.string().trim().min(1).max(50),
  phone: z.string().trim().min(1).max(200),
});
export type SentFrom = z.infer<typeof SentFrom>;

export const AppFeedback = SentFrom.extend({ message: FeedbackMessage });
export type AppFeedback = z.infer<typeof AppFeedback>;

// An answer of capy's that was bad, with what it answered
export const AnswerReport = SentFrom.extend({
  question: z.string().max(REPORT_MAX_LENGTH),
  answer: z.string().trim().min(1).max(REPORT_MAX_LENGTH),
});
export type AnswerReport = z.infer<typeof AnswerReport>;
