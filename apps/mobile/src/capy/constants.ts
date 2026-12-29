export const CHAT_AGREED_KEY = "chatAgreedGemini";
// The server sends something every 15 seconds, so this long without a word means it is gone
export const CHAT_SILENCE_MS = 45_000;
export const CONNECTION_LOST =
  "Lost the connection. If capy finished anyway, the answer is in past chats.";
// Apple doesn't allow saying where to buy more, Google does as long as it isn't a link
export const OUT_OF_CREDITS_IOS =
  "you're out of capy credits. your lists and reminders still work.";
export const OUT_OF_CREDITS_ANDROID = "you're out of capy credits. you can get more on heycapy.xyz";
export const FIRST_REPLIES = ["what's due this week?", "what's late?", "plan my day"];
export const NO_CHATS = "no past chats yet";
export const NOT_DELETED = "that chat wasn't deleted";
export const AGREE_TITLE = "before we chat";
export const AGREE_TEXT =
  "To answer, capy sends your messages and what it needs from your buckets to Google's Gemini, an AI service. If you added your own AI key on the web, they go to that company instead.";
