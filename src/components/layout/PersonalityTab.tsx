import { PANEL_ROWS } from "@/components/ui/constants";
import { cn } from "@/lib/utils";
import { SwitchRow } from "./SwitchRow";
import { OptionGroup } from "@/components/ui/OptionGroup";
import { FAVORITE_TONE_OPTIONS, GROUP_LABEL, HINT, TONE_OPTIONS } from "./settings-constants";
import type { UserTone } from "./settings-constants";
import { CUSTOM_PROMPT_MAX_LENGTH } from "@heycapy/core/capy/settings";

type PersonalityTabProps = {
  personalityTone: UserTone;
  setPersonalityTone: (v: UserTone) => void;
  personalityCustomPrompt: string;
  setPersonalityCustomPrompt: (v: string) => void;
  personalityEmoji: boolean;
  setPersonalityEmoji: (v: boolean) => void;
  pending: boolean;
};

export function PersonalityTab({
  personalityTone,
  setPersonalityTone,
  personalityCustomPrompt,
  setPersonalityCustomPrompt,
  personalityEmoji,
  setPersonalityEmoji,
  pending,
}: PersonalityTabProps) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label className={GROUP_LABEL}>tone</label>
        <OptionGroup
          options={TONE_OPTIONS}
          value={personalityTone}
          onChange={setPersonalityTone}
          disabled={pending}
        />
        <div className="border-border border-rule mt-1 flex flex-col gap-1.5 border-t pt-2.5">
          <span className="text-muted-foreground font-ui text-2xs">my favorite</span>
          <OptionGroup
            options={FAVORITE_TONE_OPTIONS}
            value={personalityTone}
            onChange={setPersonalityTone}
            disabled={pending}
          />
        </div>
      </div>
      {personalityTone === "custom" && (
        <div className="flex flex-col gap-1.5">
          <label className={GROUP_LABEL}>custom prompt</label>
          <textarea
            value={personalityCustomPrompt}
            onChange={(e) => setPersonalityCustomPrompt(e.target.value)}
            placeholder="Describe the tone and style..."
            maxLength={CUSTOM_PROMPT_MAX_LENGTH}
            disabled={pending}
            rows={4}
            className="border-border placeholder:text-muted-foreground/50 focus:border-foreground font-ui w-full resize-none border-b bg-transparent py-1.5 text-xs outline-none disabled:opacity-50"
          />
          <p className={HINT}>
            only how it should sound, like &quot;talk like a pirate&quot;. keep it friendly: prompts
            that ask for anything else are refused.
          </p>
        </div>
      )}
      <div className={cn(PANEL_ROWS, "mb-0")}>
        <SwitchRow
          label="use emoji"
          on={personalityEmoji}
          onChange={setPersonalityEmoji}
          disabled={pending}
        />
      </div>
    </>
  );
}
