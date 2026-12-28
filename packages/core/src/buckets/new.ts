import * as z from "zod/mini";

// The templates that need no setting up on the web
export const BUCKET_KINDS = ["blank", "reminders", "subscriptions", "todo", "work"] as const;
export type BucketKind = (typeof BUCKET_KINDS)[number];

export const NewBucket = z.strictObject({ name: z.string(), kind: z.enum(BUCKET_KINDS) });
export type NewBucket = z.infer<typeof NewBucket>;
