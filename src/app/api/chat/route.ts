import { z } from "zod";
import { CHAT_MESSAGE_MAX_LENGTH } from "@heycapy/core/capy/chat";
import { answerChat } from "@/lib/ai/chat";
import { chatResponse } from "@/lib/ai/chat-response";
import { requireApiSession } from "@/lib/auth/session";
import { outOfCreditsMessage } from "@/lib/billing/dodo";
import { parseProviderError } from "@/lib/errors";

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string().max(CHAT_MESSAGE_MAX_LENGTH),
      })
    )
    .max(100),
  sessionId: z.number().nullish(),
});

export async function POST(req: Request) {
  const [session, authErr] = await requireApiSession();
  if (authErr) return authErr;

  const parsed = bodySchema.safeParse(await req.json());
  const text = parsed.data?.messages.findLast((m) => m.role === "user")?.content;
  if (!text) return new Response("Bad request", { status: 400 });

  return chatResponse(
    (send) =>
      answerChat({
        userId: session.userId,
        text,
        chatId: parsed.data?.sessionId ?? null,
        channel: "web",
        outOfCredits: outOfCreditsMessage(),
        send,
      }),
    parseProviderError
  );
}
