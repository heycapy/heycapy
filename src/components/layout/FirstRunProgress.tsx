import { cn } from "@/lib/utils";

type FirstRunProgressProps = {
  step: number;
  total: number;
};

export function FirstRunProgress({ step, total }: FirstRunProgressProps) {
  const shown = Math.min(step, total);
  return (
    <div
      role="progressbar"
      aria-label="setup progress"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={shown}
      aria-valuetext={step > total ? "all set" : `step ${shown} of ${total}`}
      className="flex gap-1.5 px-4 pt-3"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={cn("h-1 flex-1 rounded-full", i < step ? "bg-foreground" : "bg-border")}
        />
      ))}
    </div>
  );
}
