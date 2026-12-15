import { cn } from "@/lib/utils";
import { FIRST_RUN_STEPS, type FirstRunStep } from "./settings-constants";

type FirstRunStepsProps = {
  step: FirstRunStep;
  // how far along the steps have been reached, going back doesn't take the ticks away
  reached: number;
  onGo: (step: FirstRunStep) => void;
};

// Any step reached is a button to go to; the progress strip says the rest to a screen reader
export function FirstRunSteps({ step, reached, onGo }: FirstRunStepsProps) {
  const index = FIRST_RUN_STEPS.indexOf(step);
  const ticked = (i: number) => i < reached;
  const open = (i: number) => i <= reached && i !== index;
  return (
    <nav aria-label="setup steps" className="border-border w-40 shrink-0 border-r px-3 py-4">
      <ol className="flex flex-col gap-1">
        {FIRST_RUN_STEPS.map((name, i) => {
          const row = cn(
            "rounded-control font-ui flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs",
            i === index ? "bg-muted/40 text-foreground" : "text-muted-foreground"
          );
          const mark = (
            <span
              aria-hidden
              className={cn(
                "border-border flex size-4 shrink-0 items-center justify-center border text-[10px]",
                ticked(i) && "bg-foreground text-background border-foreground"
              )}
            >
              {ticked(i) ? "✓" : i + 1}
            </span>
          );
          return (
            <li key={name}>
              {open(i) ? (
                <button
                  type="button"
                  onClick={() => onGo(name)}
                  className={cn(
                    row,
                    "hover:text-foreground outline-offset-2 focus-visible:outline-2"
                  )}
                >
                  {mark}
                  {name}
                </button>
              ) : (
                <span aria-current={i === index ? "step" : undefined} className={row}>
                  {mark}
                  {name}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
