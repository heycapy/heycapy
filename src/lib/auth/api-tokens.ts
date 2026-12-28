import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import type { DbHandle } from "@/lib/db/handle";
import { apiTokens, users } from "@/lib/db/schema";
import { API_TOKEN_BYTES, API_TOKEN_PREFIX, API_TOKEN_USED_EVERY_MS } from "./constants";
import type { SessionPayload } from "./session";

// The token is random and long, so a plain hash can't be guessed back the way a password's could
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// The only time the token itself exists here: the device keeps it, the database keeps its hash
export function issueApiToken(
  h: DbHandle,
  userId: number,
  deviceName: string,
  now = new Date()
): string {
  const token = API_TOKEN_PREFIX + randomBytes(API_TOKEN_BYTES).toString("base64url");
  h.insert(apiTokens)
    .values({ userId, deviceName, tokenHash: hashToken(token), lastUsedAt: now, createdAt: now })
    .run();
  return token;
}

export function verifyApiToken(
  h: DbHandle,
  token: string,
  now = new Date()
): SessionPayload | null {
  const row = h
    .select({
      id: apiTokens.id,
      lastUsedAt: apiTokens.lastUsedAt,
      userId: users.id,
      email: users.email,
    })
    .from(apiTokens)
    .innerJoin(users, eq(users.id, apiTokens.userId))
    .where(eq(apiTokens.tokenHash, hashToken(token)))
    .get();
  if (!row) return null;
  if (now.getTime() - row.lastUsedAt.getTime() >= API_TOKEN_USED_EVERY_MS) {
    h.update(apiTokens).set({ lastUsedAt: now }).where(eq(apiTokens.id, row.id)).run();
  }
  return { userId: row.userId, email: row.email };
}

export function apiTokenId(h: DbHandle, token: string): number | null {
  const row = h
    .select({ id: apiTokens.id })
    .from(apiTokens)
    .where(eq(apiTokens.tokenHash, hashToken(token)))
    .get();
  return row?.id ?? null;
}

export type SignedInDevice = { id: number; name: string; lastUsedAt: Date; addedAt: Date };

export function signedInDevices(h: DbHandle, userId: number): SignedInDevice[] {
  return h
    .select({
      id: apiTokens.id,
      name: apiTokens.deviceName,
      lastUsedAt: apiTokens.lastUsedAt,
      addedAt: apiTokens.createdAt,
    })
    .from(apiTokens)
    .where(eq(apiTokens.userId, userId))
    .orderBy(asc(apiTokens.id))
    .all();
}

export function signOutDevice(h: DbHandle, userId: number, id: number): void {
  h.delete(apiTokens)
    .where(and(eq(apiTokens.userId, userId), eq(apiTokens.id, id)))
    .run();
}

export function revokeApiToken(h: DbHandle, userId: number, token: string): void {
  h.delete(apiTokens)
    .where(and(eq(apiTokens.userId, userId), eq(apiTokens.tokenHash, hashToken(token))))
    .run();
}

export function revokeAllApiTokens(h: DbHandle, userId: number): void {
  h.delete(apiTokens).where(eq(apiTokens.userId, userId)).run();
}
