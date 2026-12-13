import { DEFAULT_THEME } from "@/constants";
import { LookPreview } from "@/components/looks/LookPreview";
import type { Look } from "@/components/looks/constants";
import { HINT, LABEL, THEMES } from "./settings-constants";
import { ThemePicker } from "./ThemePicker";

type FirstRunThemeStepProps = {
  theme: string | undefined;
  look: Look;
  onPick: (theme: string) => void;
};

export function FirstRunThemeStep({ theme, look, onPick }: FirstRunThemeStepProps) {
  const current = THEMES.find((t) => t.id === theme);
  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className={LABEL}>pick a theme</h2>
        <p className={HINT}>colors only. change it any time in tweaks → appearance.</p>
      </div>
      <ThemePicker theme={theme} onPick={onPick} />
      <p aria-live="polite" className="text-foreground font-ui text-xs">
        {current?.label}
        {current?.id === DEFAULT_THEME && <span className="text-muted-foreground"> · default</span>}
      </p>
      <LookPreview look={look} />
    </>
  );
}
