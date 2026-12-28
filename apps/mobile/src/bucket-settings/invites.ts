import { z } from "zod";
import type { ServerCall } from "@/server/useServerCall";

const Invites = z.object({
  invites: z.array(z.object({ id: z.number(), expiresAt: z.coerce.date() })),
  membersMax: z.number(),
});
const Fresh = z.object({ code: z.string(), appUrl: z.string().nullable() });

export type Invites = z.infer<typeof Invites>;
export type Invite = Invites["invites"][number];

const done = z.undefined();

export function peopleCalls(bucketId: number) {
  const path = `buckets/${bucketId}`;
  return {
    invites: { path: `${path}/invites`, method: "GET", answer: Invites },
    invite: { path: `${path}/invites`, method: "POST", answer: Fresh },
    cancel: (id: number) => ({ path: `${path}/invites/${id}`, method: "DELETE", answer: done }),
    remove: (userId: number) => ({
      path: `${path}/members/${userId}`,
      method: "DELETE",
      answer: done,
    }),
    makeOwner: (userId: number) => ({
      path: `${path}/owner`,
      method: "PUT",
      body: { userId },
      answer: done,
    }),
  } satisfies Record<string, ServerCall<unknown> | ((id: number) => ServerCall<unknown>)>;
}

// A server that doesn't know its own address is where this phone found it
export const inviteText = (
  bucket: string,
  { code, appUrl }: z.infer<typeof Fresh>,
  server: string
): string => `Join “${bucket}” on heycapy: ${appUrl ?? server}/join/${code}`;

export function timeLeft({ expiresAt }: Invite, now: Date): string {
  const hours = Math.max(1, Math.round((expiresAt.getTime() - now.getTime()) / 3_600_000));
  return hours === 1 ? "1 hour left" : `${hours} hours left`;
}
