import { z } from "zod";

export const CHAT_MESSAGE_MAX_LENGTH = 10_000;
export const CHAT_REPLIES_MAX = 3;

export const ChatMessage = z.strictObject({
  text: z.string().trim().min(1).max(CHAT_MESSAGE_MAX_LENGTH),
  // Left out for the first message of a new chat
  chatId: z.number().int().positive().nullish(),
});
export type ChatMessage = z.infer<typeof ChatMessage>;

// One per line of the answer to a message
export const ChatEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("status"), text: z.string() }),
  z.object({
    type: z.literal("reply"),
    text: z.string(),
    // What the person may want to say next, to tap
    replies: z.array(z.string()).optional(),
  }),
  z.object({ type: z.literal("error"), error: z.string() }),
  z.object({ type: z.literal("done"), sessionId: z.number().nullable() }),
]);
export type ChatEvent = z.infer<typeof ChatEvent>;

export const PastChats = z.object({
  chats: z.array(z.object({ id: z.number(), title: z.string(), updatedAt: z.coerce.date() })),
});
export type PastChatInfo = z.infer<typeof PastChats>["chats"][number];

export const PastChat = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })),
});

// Null for someone whose messages cost no credits
export const ChatCredits = z.object({
  credits: z.object({ left: z.number(), low: z.boolean() }).nullable(),
});
export type ChatCredits = z.infer<typeof ChatCredits>["credits"];
