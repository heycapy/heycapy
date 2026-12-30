import { SENT_TITLE_MS } from "./constants";

export type SentTitle = { text: string; at: number; seen: boolean };

export const sentTitle = (text: string, at: number): SentTitle => ({ text, at, seen: false });

// A key pressed just as the title is emptied makes the phone keep its old text, so what was added
// comes back in front of the new letters until it catches up
export function withoutSent(
  text: string,
  before: string,
  sent: SentTitle | null,
  now: number
): { text: string; sent: SentTitle | null } {
  const comesBack =
    sent !== null &&
    text.startsWith(sent.text) &&
    (sent.seen || (before === "" && now - sent.at < SENT_TITLE_MS));
  if (!comesBack) return { text, sent: null };
  return { text: text.slice(sent.text.length), sent: { ...sent, seen: true } };
}
