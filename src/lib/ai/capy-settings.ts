import { eq } from "drizzle-orm";
import type { CapySettings, CapySettingsPatch, PersonalityTone } from "@heycapy/core/capy/settings";
import { CUSTOM_PROMPT_REQUIRED_ERROR } from "@/constants";
import { isHosted } from "@/lib/credits";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { logAIError } from "@/lib/errors";
import { getAIProvider } from ".";
import { reviewCustomPrompt } from "./personality";

type Style = { tone: PersonalityTone; prompt: string | null };
type SavedStyle = {
  personalityTone: PersonalityTone;
  personalityCustomPrompt: string | null;
};

// A prompt is saved without a review while another tone is picked, so only one in use counts as seen
export async function customPromptError(
  { tone, prompt }: Style,
  saved: SavedStyle | undefined
): Promise<string | null> {
  if (!isHosted() || tone !== "custom" || !prompt) return null;
  if (saved?.personalityTone === "custom" && prompt === saved.personalityCustomPrompt) return null;
  try {
    return await reviewCustomPrompt(getAIProvider(), prompt);
  } catch (err) {
    logAIError(err, "personality-review");
    return null;
  }
}

function savedStyle(userId: number) {
  return db
    .select({
      personalityTone: userSettings.personalityTone,
      personalityCustomPrompt: userSettings.personalityCustomPrompt,
      personalityEmoji: userSettings.personalityEmoji,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .get();
}

export function getCapySettings(userId: number): CapySettings | null {
  const saved = savedStyle(userId);
  if (!saved) return null;
  return {
    tone: saved.personalityTone,
    customPrompt: saved.personalityCustomPrompt ?? "",
    emoji: saved.personalityEmoji,
  };
}

type PatchResult = { ok: true; settings: CapySettings } | { ok: false; error: string };

export async function patchCapySettings(
  userId: number,
  patch: CapySettingsPatch
): Promise<PatchResult> {
  const saved = savedStyle(userId);
  if (!saved) return { ok: false, error: "Settings not found" };

  const tone = patch.tone ?? saved.personalityTone;
  const prompt =
    patch.customPrompt === undefined
      ? saved.personalityCustomPrompt
      : patch.customPrompt.trim() || null;
  if (tone === "custom" && !prompt) return { ok: false, error: CUSTOM_PROMPT_REQUIRED_ERROR };
  const error = await customPromptError({ tone, prompt }, saved);
  if (error) return { ok: false, error };

  db.update(userSettings)
    .set({
      personalityTone: patch.tone,
      personalityEmoji: patch.emoji,
      // With the tone it was reviewed for, the review can take a while and the web can save meanwhile
      ...((patch.customPrompt !== undefined || patch.tone === "custom") && {
        personalityCustomPrompt: prompt,
      }),
      updatedAt: new Date(),
    })
    .where(eq(userSettings.userId, userId))
    .run();
  const settings = getCapySettings(userId);
  return settings ? { ok: true, settings } : { ok: false, error: "Settings not found" };
}
