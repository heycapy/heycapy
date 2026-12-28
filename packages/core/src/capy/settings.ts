import { z } from "zod";

export const PERSONALITY_TONES = [
  "chill",
  "professional",
  "motivational",
  "rude_funny",
  "custom",
] as const;
export type PersonalityTone = (typeof PERSONALITY_TONES)[number];

export const CUSTOM_PROMPT_MAX_LENGTH = 1000;

export const CapySettings = z.object({
  tone: z.enum(PERSONALITY_TONES),
  customPrompt: z.string(),
  emoji: z.boolean(),
});
export type CapySettings = z.infer<typeof CapySettings>;

// Anything left out stays as it is
export const CapySettingsPatch = z.strictObject({
  tone: CapySettings.shape.tone.optional(),
  customPrompt: z.string().max(CUSTOM_PROMPT_MAX_LENGTH).optional(),
  emoji: CapySettings.shape.emoji.optional(),
});
export type CapySettingsPatch = z.infer<typeof CapySettingsPatch>;
