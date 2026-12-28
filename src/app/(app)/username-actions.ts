"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionResult } from "@/types/result";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import {
  suggestUsername,
  usernameAllowance,
  usernameAvailability,
  type UsernameAllowance,
  type UsernameAvailability,
} from "@/lib/account/username";
import { renameSelf } from "@/lib/account/rename";
import { USERNAME_INPUT_MAX_LENGTH } from "@/lib/account/constants";

const UsernameInput = z.string().max(USERNAME_INPUT_MAX_LENGTH);

export async function getUsernameAction(): Promise<
  ActionResult<{ username: string | null; allowance: UsernameAllowance }>
> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const [user, allowance] = await Promise.all([
    db.query.users.findFirst({ columns: { username: true }, where: eq(users.id, session.userId) }),
    usernameAllowance(session.userId),
  ]);
  if (!allowance) return { ok: false, error: "Unauthorized" };
  return { ok: true, username: user?.username ?? null, allowance };
}

export async function checkUsernameAction(
  name: string
): Promise<ActionResult<{ availability: UsernameAvailability }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = UsernameInput.safeParse(name);
  if (!parsed.success) return { ok: false, error: "That username is too long" };
  return { ok: true, availability: await usernameAvailability(session.userId, parsed.data) };
}

export async function suggestUsernameAction(): Promise<ActionResult<{ username: string }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  return { ok: true, username: await suggestUsername(session.userId) };
}

export async function changeUsernameAction(
  name: string
): Promise<ActionResult<{ username: string; allowance: UsernameAllowance }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = UsernameInput.safeParse(name);
  if (!parsed.success) return { ok: false, error: "That username is too long" };

  const result = await renameSelf(session.userId, parsed.data);
  if (!result.ok) return result;
  revalidatePath("/", "layout");
  return { ok: true, username: result.username, allowance: result.allowance };
}
