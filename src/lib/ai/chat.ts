import { eq } from "drizzle-orm";
import type { ChatEvent } from "@heycapy/core/capy/chat";
import { AI_REQUEST_TIMEOUT_MS, OLLAMA_REQUEST_TIMEOUT_MS } from "@/constants";
import { listLiveBuckets } from "@/lib/buckets/access";
import { chargesCredits, holdMessageCredit, refundMessageCredit } from "@/lib/credits";
import { emailIfCreditsRanOut } from "@/lib/credits/ran-out";
import { decryptValue } from "@/lib/crypto";
import { db } from "@/lib/db";
import { userSettings, users } from "@/lib/db/schema";
import { withMemberNames } from "./assigneeArgs";
import { getUpcomingItems } from "./capyTools";
import { findChat, saveExchange } from "./chat-store";
import { chatHistory, compactSessionIfNeeded } from "./compact";
import { getAIProvider } from "./index";
import { withItemLinks } from "./item-links";
import { takeReplies } from "./replies";
import { runAgent, type AgentStep } from "./runAgent";
import { recordKeyResult } from "./status";
import { buildSystemPrompt } from "./systemPrompt";
import { toolLogLine } from "./toolLog";
import { toolStatus } from "./toolStatus";
import type { AgentMessage, TokenUsage } from "./types";
import { recordUsage } from "./usage";

type ChatCall = {
  userId: number;
  text: string;
  chatId: number | null;
  channel: "web" | "app";
  outOfCredits: string;
  send: (event: ChatEvent) => void;
  // Also when the answer failed after it
  onChanged?: () => void;
};

export async function answerChat({
  userId,
  text,
  chatId,
  channel,
  outOfCredits,
  send,
  onChanged,
}: ChatCall): Promise<void> {
  const [settings, user, userBuckets, chat] = await Promise.all([
    db.query.userSettings.findFirst({ where: eq(userSettings.userId, userId) }),
    db.query.users.findFirst({ where: eq(users.id, userId) }),
    listLiveBuckets(userId).then((buckets) => withMemberNames(userId, buckets)),
    chatId ? findChat(userId, chatId) : undefined,
  ]);

  const timezone = settings?.timezone ?? "UTC";
  const provider = getAIProvider({
    provider: settings?.aiProvider,
    model: settings?.aiModel,
    apiKey: settings?.aiApiKey ? decryptValue(settings.aiApiKey) : null,
    ollamaUrl: settings?.aiOllamaUrl,
    useOwnKey: settings?.aiUseOwnKey,
  });
  const upcomingItems = await getUpcomingItems(userId, timezone);

  const messages: AgentMessage[] = [
    {
      role: "system",
      content: buildSystemPrompt(
        settings ?? null,
        userBuckets,
        user?.email ?? "",
        new Date(),
        upcomingItems,
        channel
      ),
    },
    ...(chat ? await chatHistory(chat.id, text) : [{ role: "user" as const, content: text }]),
  ];

  const bucketNames = new Map(userBuckets.map((b) => [b.id, b.name]));
  const bucketName = (id: unknown) => bucketNames.get(Number(id)) ?? null;
  const onStep = (step: AgentStep) =>
    send({
      type: "status",
      text: step.kind === "thinking" ? "thinking" : toolStatus(step.call, bucketName),
    });

  const hold = chargesCredits(provider.meta) ? holdMessageCredit(userId) : undefined;
  if (hold === null) {
    send({ type: "error", error: outOfCredits });
    return;
  }
  const usage: TokenUsage[] = [];
  const toolLog: string[] = [];
  let savedId = chat?.id ?? null;
  let reply: ReturnType<typeof takeReplies>;
  let answered = false;
  try {
    const written = await runAgent({
      provider,
      messages,
      userId,
      timezone,
      timeoutMs:
        provider.meta.provider === "ollama" ? OLLAMA_REQUEST_TIMEOUT_MS : AI_REQUEST_TIMEOUT_MS,
      onStep,
      onUsage: (u) => usage.push(u),
      onToolResult: (call, result) => {
        const line = toolLogLine(call, result);
        if (line) toolLog.push(line);
      },
    }).catch(async (err: unknown) => {
      await recordKeyResult(userId, provider.meta, err);
      throw err;
    });
    await recordKeyResult(userId, provider.meta);
    const answer = withItemLinks(userId, written, channel);

    reply = channel === "app" ? takeReplies(answer) : { text: answer, replies: [] };
    if (reply.text) {
      savedId = await saveExchange(userId, savedId, {
        question: text,
        answer: reply.text,
        toolLog: toolLog.join("\n") || null,
      });
      answered = true;
    }
  } finally {
    // Also when the answer failed part way: the calls made before it still cost tokens
    recordUsage({ userId, sessionId: savedId, source: "web", meta: provider.meta, calls: usage });
    if (hold && !answered) refundMessageCredit(hold);
    if (toolLog.length > 0) onChanged?.();
  }

  send({
    type: "reply",
    text: reply.text || "Something went wrong. Please try again.",
    ...(reply.replies.length > 0 && { replies: reply.replies }),
  });
  send({ type: "done", sessionId: savedId });
  if (hold && answered) void emailIfCreditsRanOut(userId, hold);

  if (savedId) {
    void compactSessionIfNeeded(userId, savedId, provider, settings?.aiCompactThreshold ?? 40);
  }
}
