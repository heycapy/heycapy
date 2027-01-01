import { DEFAULT_LOOK } from "@/constants";
import type { Look } from "@/components/looks/constants";
import { TextButton } from "@/components/ui/TextButton";
import { cn } from "@/lib/utils";
import { HINT, LABEL, LOOK_BLURB, LOOK_OPTIONS } from "./settings-constants";

type FirstRunLookStepProps = {
  look: Look;
  onPick: (look: Look) => void;
  onKeepDefault: () => void;
};

export function FirstRunLookStep({ look, onPick, onKeepDefault }: FirstRunLookStepProps) {
  const options = [...LOOK_OPTIONS].sort(
    (a, b) => Number(b.value === DEFAULT_LOOK) - Number(a.value === DEFAULT_LOOK)
  );
  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className={LABEL}>pick a look</h2>
        <p className={HINT}>how buttons, boxes and icons are drawn.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={value === look}
            onClick={() => onPick(value)}
            className={cn(
              "rounded-panel border-border/50 hover:border-border flex flex-col gap-1 border p-3 text-left outline-offset-2",
              "focus-visible:outline-foreground focus-visible:outline-2",
              value === look && "border-foreground bg-muted/30"
            )}
          >
            <span className="text-foreground font-ui text-xs">
              {label}
              {value === DEFAULT_LOOK && <span className="text-muted-foreground"> · default</span>}
            </span>
            <span className={cn(HINT, "max-sm:hidden")}>{LOOK_BLURB[value]}</span>
          </button>
        ))}
      </div>
      <TextButton variant="ghost" onClick={onKeepDefault} className="self-start">
        keep default
      </TextButton>
    </>
  );
}
