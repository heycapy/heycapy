import * as z from "zod/mini";
import { FieldDef, ReminderOffsets } from "../rules/schemas";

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
  repeat: z.optional(z.enum(["once", "daily", FROM_TWEAKS])),
  overdue: z.optional(z.union([z.boolean(), fromTweaks])),
  // All of them, in their order
  fields: z.optional(z.array(FieldDef)),
});

export type BucketSettingsPatch = z.infer<typeof BucketSettingsPatch>;
