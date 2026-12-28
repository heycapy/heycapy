import { z } from "zod";
import { CHANNELS, ReminderOffsets } from "../rules/schemas";

// What an app may change of a person's reminder settings. Anything left out stays as it is
export const ReminderSettingsPatch = z.strictObject({
  quietHours: z.strictObject({ from: z.string(), to: z.string() }).nullable().optional(),
  defaultReminders: z.custom<number[]>((v) => ReminderOffsets.safeParse(v).success).optional(),
  repeat: z.enum(["once", "daily"]).optional(),
  notifyWhenOverdue: z.boolean().optional(),
  // null for every channel that is set up
  medium: z.array(z.enum(CHANNELS)).nullable().optional(),
});

export type ReminderSettingsPatch = z.infer<typeof ReminderSettingsPatch>;
