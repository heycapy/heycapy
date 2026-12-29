export const CHAT_AGREED_KEY = "chatAgreedGemini";
// The server sends something every 15 seconds, so this long without a word means it is gone
export const CHAT_SILENCE_MS = 45_000;
export const CONNECTION_LOST =
  "Lost the connection. If capy finished anyway, the answer is in past chats.";
export const OUT_OF_CREDITS = "you're out of capy credits";
export const FIRST_REPLIES = ["what's due this week?", "what's late?", "plan my day"];
export const NO_CHATS = "no past chats yet";
export const NOT_DELETED = "that chat wasn't deleted";
export const AGREE_TITLE = "before we chat";
export const AGREE_TEXT =
  "To answer, capy sends your messages and what it needs from your buckets to Google's Gemini, an AI service. If you added your own AI key on the web, they go to that company instead.";
