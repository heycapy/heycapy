import { getAIProvider } from "@/lib/ai";
import { CAPY_TOOLS, type UpcomingItem } from "@/lib/ai/capyTools";
import { buildSystemPrompt } from "@/lib/ai/systemPrompt";
import { BUCKETS, EVAL_NOW, EVAL_TIMEZONE, EVAL_USER_EMAIL, UPCOMING } from "./fixtures";

export type CapyCall = { name: string; args: Record<string, unknown> };
export type CapyTurn = { reply: string | null; calls: CapyCall[] };

const SETTINGS = {
  personalityTone: "chill",
  personalityEmoji: false,
  personalityCustomPrompt: null,
  timezone: EVAL_TIMEZONE,
} as const;

// Only the model's first reply: no tool runs, so nothing touches a database and a case costs one call
export async function capyTurn(
  message: string,
  upcoming: UpcomingItem[] = UPCOMING
): Promise<CapyTurn> {
  const system = buildSystemPrompt(SETTINGS, BUCKETS, EVAL_USER_EMAIL, EVAL_NOW, upcoming);
  const result = await getAIProvider().complete(
    [
      { role: "system", content: system },
      { role: "user", content: message },
    ],
    CAPY_TOOLS
  );
  return {
    reply: result.content,
    calls: result.toolCalls.map((call) => ({ name: call.name, args: call.arguments })),
  };
}
