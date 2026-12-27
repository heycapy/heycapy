"use server";

import { z } from "zod";
import type { ActionResult } from "@/types/result";
import { signedInDevices, signOutDevice, type SignedInDevice } from "@/lib/auth/api-tokens";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function getSignedInDevicesAction(): Promise<
  ActionResult<{ devices: SignedInDevice[] }>
> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  return { ok: true, devices: signedInDevices(db, session.userId) };
}

export async function signOutDeviceAction(id: number): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.number().int().positive().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid device" };
  signOutDevice(db, session.userId, parsed.data);
  return { ok: true };
}
