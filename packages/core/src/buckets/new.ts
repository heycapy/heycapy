import * as z from "zod/mini";

export const BUCKET_KINDS = ["reminders", "subscriptions", "work", "birthdays"] as const;
export type BucketKind = (typeof BUCKET_KINDS)[number];
export const DEFAULT_BUCKET_KIND: BucketKind = "reminders";

export const NewBucket = z.strictObject({ name: z.string(), kind: z.enum(BUCKET_KINDS) });
export type NewBucket = z.infer<typeof NewBucket>;
