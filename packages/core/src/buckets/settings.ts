import * as z from "zod/mini";
import { FieldDef, MemberChannels, ReminderOffsets } from "../rules/schemas";
import { parseClock } from "../time/zoned";

// Instead of a value: whatever the owner's tweaks say
export const FROM_TWEAKS = "tweaks";
const fromTweaks = z.literal(FROM_TWEAKS);

// What an app may change of a bucket's settings. Anything left out stays as it is
export const BucketSettingsPatch = z.strictObject({
  name: z.optional(z.string()),
  sortBy: z.optional(z.enum(["deadline", "created_at", "manual"])),
  showCompleted: z.optional(z.boolean()),
  recurrenceMode: z.optional(z.enum(["wait", "moveOn", "afterCompletion"])),
  defaultReminders: z.optional(z.union([ReminderOffsets, fromTweaks])),
  // "HH:MM", when all-day items remind and ring
  notifyAt: z.optional(
    z.union([z.string().check(z.refine((clock) => parseClock(clock) !== null)), fromTweaks])
  ),
  repeat: z.optional(z.enum(["once", "daily", FROM_TWEAKS])),
  overdue: z.optional(z.union([z.boolean(), fromTweaks])),
  // Tells the owner about an item another app sent
  notifyOnArrival: z.optional(z.boolean()),
  // All of them, in their order
  fields: z.optional(z.array(FieldDef)),
});

export type BucketSettingsPatch = z.infer<typeof BucketSettingsPatch>;

const Media = MemberChannels.shape.medium;

// Where one person's reminders for the bucket go. While it follows tweaks the picks are theirs
export const BucketChannelsPatch = z.strictObject({
  followsTweaks: z.boolean(),
  medium: Media,
  webhooks: MemberChannels.shape.webhooks,
});
export type BucketChannelsPatch = z.infer<typeof BucketChannelsPatch>;

export const BucketChannels = z.object({
  ...BucketChannelsPatch.shape,
  // What can be picked: channels that are set up, and the person's other apps
  working: Media,
  apps: z.array(z.object({ id: z.number(), name: z.string() })),
});
export type BucketChannels = z.infer<typeof BucketChannels>;
