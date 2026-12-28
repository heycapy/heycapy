import { CHAT_REPLIES_MAX } from "@heycapy/core/capy/chat";
import { CHAT_REPLY_MAX_LENGTH } from "@/constants";

const REPLIES = /<replies>([\s\S]*?)(?:<\/replies>|$)/gi;

// Takes the replies to tap out of an answer, also when the model left the end tag out
export function takeReplies(answer: string): { text: string; replies: string[] } {
  const offered = [...answer.matchAll(REPLIES)].at(-1)?.[1] ?? "";
  const replies = offered
    .split(/[|\n]/)
    .map((reply) => reply.trim())
    .filter((reply) => reply !== "" && reply.length <= CHAT_REPLY_MAX_LENGTH);
  return {
    text: answer.replace(REPLIES, "").trim(),
    replies: [...new Set(replies)].slice(0, CHAT_REPLIES_MAX),
  };
}
