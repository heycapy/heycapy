import { z } from "zod";
import { ReminderOffsets } from "../rules/schemas";

// What an app may change of a person's reminder settings. Anything left out stays as it is
export const ReminderSettingsPatch = z.strictObject({
  quietHours: z.strictObject({ from: z.string(), to: z.string() }).nullable().optional(),
  defaultReminders: z.custom<number[]>((v) => ReminderOffsets.safeParse(v).success).optional(),
});

export type ReminderSettingsPatch = z.infer<typeof ReminderSettingsPatch>;
