"use server";

import type { ActionResult } from "@/types/result";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "./action-helpers";
import { publicAppUrl } from "@/lib/app-url";
import {
  deadlineHints,
  type DeadlineDraft,
  type DeadlineHint,
} from "@/lib/reminders/deadline-hints";
import { isKnownTimezone } from "@/lib/timezones/valid";
import {
  createInvite,
  listOpenInvites,
  revokeInvite,
  type PendingInvite,
} from "@/lib/buckets/invites";
import { INVITE_GONE } from "@/lib/buckets/constants";
import { joinBucket } from "@/lib/buckets/join";
import { leaveBucketNow, removeMemberNow, transferOwnershipNow } from "@/lib/buckets/membership";
import { listMembers, type BucketMember } from "@/lib/buckets/members";

export async function joinBucketAction(
  code: string
): Promise<ActionResult<{ bucketId: number; bucketName: string; alreadyMember: boolean }>> {
  const session = await requireSession();
  const result = await joinBucket(session.userId, code);
  if (result.ok) revalidatePath("/");
  return result;
}

export async function createInviteAction(
  bucketId: number
): Promise<ActionResult<{ code: string; expiresAt: Date; appUrl: string | null }>> {
  const session = await requireSession();
  const result = await createInvite(session.userId, bucketId);
  if (!result.ok) return result;
  return { ok: true, code: result.code, expiresAt: result.expiresAt, appUrl: publicAppUrl() };
}

export async function revokeInviteAction(inviteId: number): Promise<ActionResult> {
  const session = await requireSession();
  if (!(await revokeInvite(session.userId, inviteId))) {
    return { ok: false, error: INVITE_GONE };
  }
  return { ok: true };
}

export async function listInvitesAction(
  bucketId: number
): Promise<ActionResult<{ invites: PendingInvite[] }>> {
  const session = await requireSession();
  return { ok: true, invites: await listOpenInvites(session.userId, bucketId) };
}

export async function listMembersAction(
  bucketId: number
): Promise<ActionResult<{ members: BucketMember[] }>> {
  const session = await requireSession();
  const members = await listMembers(session.userId, bucketId);
  if (!members) return { ok: false, error: "Bucket not found" };
  return { ok: true, members };
}

const DeadlineDraftSchema = z.object({
  deadline: z.string().nullable(),
  clock: z.string().nullable(),
  assigneeIds: z.array(z.number().int()),
  reminderOffsets: z.array(z.number().int()).nullable(),
});

export async function deadlineHintsAction(
  bucketId: number,
  draft: DeadlineDraft
): Promise<ActionResult<{ hints: DeadlineHint[] }>> {
  const session = await requireSession();
  const parsed = DeadlineDraftSchema.safeParse(draft);
  if (!parsed.success) return { ok: false, error: "Invalid deadline" };
  if (parsed.data.clock && !isKnownTimezone(parsed.data.clock)) {
    return { ok: false, error: "That timezone doesn't exist" };
  }
  const hints = await deadlineHints(session.userId, bucketId, parsed.data);
  if (!hints) return { ok: false, error: "Bucket not found" };
  return { ok: true, hints };
}

export async function removeMemberAction(
  bucketId: number,
  memberId: number
): Promise<ActionResult> {
  const session = await requireSession();
  const result = removeMemberNow(session.userId, bucketId, memberId);
  if (result.ok) revalidatePath("/");
  return result;
}

export async function leaveBucketAction(bucketId: number): Promise<ActionResult> {
  const session = await requireSession();
  const result = leaveBucketNow(session.userId, bucketId);
  if (result.ok) revalidatePath("/");
  return result;
}

export async function transferOwnershipAction(
  bucketId: number,
  newOwnerId: number
): Promise<ActionResult> {
  const session = await requireSession();
  const result = transferOwnershipNow(session.userId, bucketId, newOwnerId);
  if (result.ok) revalidatePath("/");
  return result;
}
