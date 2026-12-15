import { DEFAULT_APPEARANCE } from "@/lib/account/constants";
import type { Hand } from "@/components/looks/constants";
import { TextButton } from "@/components/ui/TextButton";
import { cn } from "@/lib/utils";
import { HAND_BLURB, HAND_OPTIONS, HINT, LABEL } from "./settings-constants";

type FirstRunHandStepProps = {
  hand: Hand;
  onPick: (hand: Hand) => void;
  onKeepDefault: () => void;
};

export function FirstRunHandStep({ hand, onPick, onKeepDefault }: FirstRunHandStepProps) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className={LABEL}>pick your hand</h2>
        <p className={HINT}>the side your thumb reaches.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {HAND_OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={value === hand}
            onClick={() => onPick(value)}
            className={cn(
              "rounded-panel border-border/50 hover:border-border flex flex-col gap-1 border p-3 text-left outline-offset-2",
              "focus-visible:outline-foreground focus-visible:outline-2",
              value === hand && "border-foreground bg-muted/30"
            )}
          >
            <span className="text-foreground font-ui text-xs">
              {label}
              {value === DEFAULT_APPEARANCE.hand && (
                <span className="text-muted-foreground"> · default</span>
              )}
            </span>
            <span className={cn(HINT, "max-sm:hidden")}>{HAND_BLURB[value]}</span>
          </button>
        ))}
      </div>
      <TextButton variant="ghost" onClick={onKeepDefault} className="self-start">
        keep default
      </TextButton>
    </>
  );
}
