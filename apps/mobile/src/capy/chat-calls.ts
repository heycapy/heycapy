import { z } from "zod";
import { ChatCredits, PastChat, PastChats } from "@heycapy/core/capy/chat";
import type { ServerCall } from "@/server/useServerCall";

export const creditsCall: ServerCall<z.infer<typeof ChatCredits>> = {
  path: "chat/credits",
  method: "GET",
  answer: ChatCredits,
};

export const pastChatsCall: ServerCall<z.infer<typeof PastChats>> = {
  path: "chat",
  method: "GET",
  answer: PastChats,
};

export const pastChatCall = (id: number): ServerCall<z.infer<typeof PastChat>> => ({
  path: `chat/${id}`,
  method: "GET",
  answer: PastChat,
});

export const deleteChatCall = (id: number): ServerCall<undefined> => ({
  path: `chat/${id}`,
  method: "DELETE",
  answer: z.undefined(),
});
