"use server";

import { getSession } from "@/lib/auth/session";
import { chatMessagesOf, deleteChat, listChats } from "@/lib/ai/chat-store";

export async function getChatSessionsAction(): Promise<
  { id: number; title: string; updatedAt: Date }[]
> {
  const session = await getSession();
  return session ? listChats(session.userId) : [];
}

export async function getChatMessagesAction(
  sessionId: number
): Promise<{ role: "user" | "assistant"; content: string }[] | null> {
  const session = await getSession();
  return session ? chatMessagesOf(session.userId, sessionId) : null;
}

export async function deleteChatSessionAction(sessionId: number): Promise<{ ok: boolean }> {
  const session = await getSession();
  return { ok: !!session && (await deleteChat(session.userId, sessionId)) };
}
