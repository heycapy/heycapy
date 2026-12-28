import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { chatMessages, chatSessions } from "@/lib/db/schema";
import { CHATS_SHOWN, CHAT_TITLE_LENGTH } from "@/constants";

const ownChat = (userId: number, chatId: number) =>
  and(eq(chatSessions.id, chatId), eq(chatSessions.userId, userId));

export const findChat = (userId: number, chatId: number) =>
  db.query.chatSessions.findFirst({ where: ownChat(userId, chatId) });

export const listChats = (userId: number) =>
  db
    .select({
      id: chatSessions.id,
      title: chatSessions.title,
      updatedAt: chatSessions.updatedAt,
    })
    .from(chatSessions)
    .where(eq(chatSessions.userId, userId))
    .orderBy(desc(chatSessions.updatedAt))
    .limit(CHATS_SHOWN);

export async function chatMessagesOf(userId: number, chatId: number) {
  if (!(await findChat(userId, chatId))) return null;
  return (
    db
      .select({ role: chatMessages.role, content: chatMessages.content })
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, chatId))
      // A question and its reply share a created_at second, ids keep their order
      .orderBy(asc(chatMessages.id))
  );
}

export async function deleteChat(userId: number, chatId: number): Promise<boolean> {
  const deleted = await db
    .delete(chatSessions)
    .where(ownChat(userId, chatId))
    .returning({ id: chatSessions.id });
  return deleted.length > 0;
}

type Exchange = { question: string; answer: string; toolLog: string | null };

// Into a new chat when there is none yet, or it was deleted while capy was answering
export async function saveExchange(
  userId: number,
  chatId: number | null,
  { question, answer, toolLog }: Exchange
): Promise<number> {
  const [open] = chatId
    ? await db
        .update(chatSessions)
        .set({ updatedAt: new Date() })
        .where(ownChat(userId, chatId))
        .returning({ id: chatSessions.id })
    : [];
  const [{ id }] = open
    ? [open]
    : await db
        .insert(chatSessions)
        .values({ userId, title: question.replace(/\n/g, " ").slice(0, CHAT_TITLE_LENGTH) })
        .returning({ id: chatSessions.id });
  await db.insert(chatMessages).values([
    { sessionId: id, userId, role: "user", content: question },
    { sessionId: id, userId, role: "assistant", content: answer, toolLog },
  ]);
  return id;
}
