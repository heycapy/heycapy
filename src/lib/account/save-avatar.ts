import { eq } from "drizzle-orm";
import { toAvatar } from "@heycapy/core/people/avatar-drawing";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { personChanged } from "@/lib/events";

// Answers with what is kept: nothing for a drawing without anything on it
export async function saveAvatar(userId: number, avatar: string | null): Promise<string | null> {
  const saved = avatar === null ? null : toAvatar([...avatar]);
  await db.update(users).set({ avatar: saved }).where(eq(users.id, userId));
  await personChanged(userId);
  return saved;
}
