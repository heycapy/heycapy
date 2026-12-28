export const INVITE_CODE_LENGTH = 8;

// Also finds the code in an invite link, or in the message it was sent with
export function normalizeInviteCode(input: string): string {
  const inLink = /\/join\/([a-z0-9-]+)/i.exec(input)?.[1];
  return (inLink ?? input).toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatInviteCode(input: string): string {
  const code = normalizeInviteCode(input).slice(0, INVITE_CODE_LENGTH);
  const half = INVITE_CODE_LENGTH / 2;
  return code.length > half ? `${code.slice(0, half)}-${code.slice(half)}` : code;
}

export const isInviteCode = (input: string): boolean =>
  normalizeInviteCode(input).length === INVITE_CODE_LENGTH;
