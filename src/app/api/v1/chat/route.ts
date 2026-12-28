import { ChatMessage } from "@heycapy/core/capy/chat";
import { NO_AI_APP_ERROR, NO_AI_ERROR, OUT_OF_CREDITS_APP_ERROR } from "@/constants";
import { answerChat } from "@/lib/ai/chat";
import { chatResponse } from "@/lib/ai/chat-response";
import { listChats } from "@/lib/ai/chat-store";
import { requireV1Session } from "@/lib/auth/v1-session";
import { invalidRequest } from "@/lib/buckets/v1-call";
import { parseProviderError } from "@/lib/errors";
import { dataEvents } from "@/lib/events";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const chats = await listChats(session.userId);
  return Response.json({ chats }, { headers: { "cache-control": "no-store" } });
}

function describe(err: unknown): string {
  const problem = parseProviderError(err);
  return problem === NO_AI_ERROR ? NO_AI_APP_ERROR : problem;
}

export async function POST(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const body = ChatMessage.safeParse(await request.json().catch(() => null));
  if (!body.success) return invalidRequest();
  const { userId } = session;
  return chatResponse(
    (send) =>
      answerChat({
        userId,
        text: body.data.text,
        chatId: body.data.chatId ?? null,
        channel: "app",
        outOfCredits: OUT_OF_CREDITS_APP_ERROR,
        send,
        onChanged: () => dataEvents.emit("refresh", userId),
      }),
    describe
  );
}
