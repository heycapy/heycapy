"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionResult } from "@/types/result";
import { deleteSession, getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { AVATAR_PATTERN } from "@heycapy/core/people/avatar";
import { ownedSharedBuckets, type SharedBucket } from "@/lib/account/delete";
import { deleteWithCode, sendDeletionCode } from "@/lib/account/deletion";
import { saveAvatar } from "@/lib/account/save-avatar";
import { LATEST_RELEASE } from "@/lib/whats-new/constants";

const AvatarInput = z.string().regex(AVATAR_PATTERN).nullable();

export async function getAvatarAction(): Promise<
  ActionResult<{ avatar: string | null; userId: number }>
> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const user = await db.query.users.findFirst({
    columns: { avatar: true },
    where: eq(users.id, session.userId),
  });
  return { ok: true, avatar: user?.avatar ?? null, userId: session.userId };
}

export async function saveAvatarAction(
  avatar: string | null
): Promise<ActionResult<{ avatar: string | null }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = AvatarInput.safeParse(avatar);
  if (!parsed.success) return { ok: false, error: "That drawing can't be saved." };

  const saved = await saveAvatar(session.userId, parsed.data);
  revalidatePath("/", "layout");
  return { ok: true, avatar: saved };
}

export async function getDeletionBlockersAction(): Promise<
  ActionResult<{ buckets: SharedBucket[] }>
> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  return { ok: true, buckets: ownedSharedBuckets(db, session.userId) };
}

export async function sendAccountDeletionCodeAction(): Promise<ActionResult<{ devCode?: string }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  return sendDeletionCode(session);
}

export async function deleteAccountAction(code: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const result = await deleteWithCode(session, code);
  if (!result.ok) return result;
  await deleteSession();
  redirect("/login");
}

export async function markReleasesSeenAction(): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  await db
    .update(users)
    .set({ lastSeenRelease: LATEST_RELEASE })
    .where(eq(users.id, session.userId));
  revalidatePath("/");
  return { ok: true };
}
