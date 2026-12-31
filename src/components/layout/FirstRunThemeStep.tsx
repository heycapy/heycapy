import { TextButton } from "@/components/ui/TextButton";
import { FIRST_RUN_THEME_IDS, HINT, LABEL, THEMES } from "./settings-constants";
import { ThemePicker } from "./ThemePicker";

type FirstRunThemeStepProps = {
  theme: string | undefined;
  onPick: (theme: string) => void;
  onKeepDefault: () => void;
};

const SHORT_LIST = FIRST_RUN_THEME_IDS.flatMap((id) => THEMES.find((t) => t.id === id) ?? []);

export function FirstRunThemeStep({ theme, onPick, onKeepDefault }: FirstRunThemeStepProps) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className={LABEL}>pick a theme</h2>
        <p className={HINT}>colors only.</p>
      </div>
      <ThemePicker theme={theme} onPick={onPick} themes={SHORT_LIST} named />
      <p className={`${HINT} max-sm:hidden`}>more themes are in tweaks → appearance.</p>
      <TextButton variant="ghost" onClick={onKeepDefault} className="self-start">
        keep default
      </TextButton>
    </>
  );
}
