import { personChanged } from "@/lib/events";
import {
  changeUsername,
  usernameAllowance,
  type UsernameAllowance,
  type UsernameChangeResult,
} from "./username";

export type RenameResult =
  { ok: true; username: string; allowance: UsernameAllowance } | { ok: false; error: string };

function changeError(result: Exclude<UsernameChangeResult, { ok: true }>): string {
  switch (result.reason) {
    case "invalid":
      return result.problem;
    case "taken":
      return "that username is taken";
    case "same":
      return "that's already your username";
    case "limit":
      return "no username changes left for now";
    case "not_found":
      return "Unauthorized";
  }
}

export async function renameSelf(userId: number, name: string): Promise<RenameResult> {
  const result = await changeUsername(userId, name);
  if (!result.ok) return { ok: false, error: changeError(result) };
  await personChanged(userId);
  const allowance = await usernameAllowance(userId);
  if (!allowance) return { ok: false, error: "Unauthorized" };
  return { ok: true, username: result.username, allowance };
}
