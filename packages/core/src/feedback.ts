import { z } from "zod";

export const FEEDBACK_MAX_LENGTH = 1000;

export const FeedbackMessage = z
  .string()
  .trim()
  .min(1, "Write something first")
  .max(FEEDBACK_MAX_LENGTH, "Message is too long");

// From the phone app, with what helps to find the problem
export const AppFeedback = z.strictObject({
  message: FeedbackMessage,
  app: z.string().trim().min(1).max(50),
  phone: z.string().trim().min(1).max(200),
});
export type AppFeedback = z.infer<typeof AppFeedback>;
