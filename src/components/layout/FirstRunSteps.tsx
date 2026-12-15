import { TickMark } from "@/components/buckets/TickBox";
import { cn } from "@/lib/utils";
import { FIRST_RUN_STEPS, type FirstRunStep } from "./settings-constants";

type FirstRunStepsProps = {
  step: FirstRunStep;
  // how far along the steps have been reached, going back doesn't take the ticks away
  reached: number;
  onGo: (step: FirstRunStep) => void;
};

// Any step reached is a button to go to: a row of boxes above the choices on a phone, a column beside them on a wide screen
export function FirstRunSteps({ step, reached, onGo }: FirstRunStepsProps) {
  const index = FIRST_RUN_STEPS.indexOf(step);
  const ticked = (i: number) => i < reached;
  const open = (i: number) => i <= reached && i !== index;
  return (
    <nav
      aria-label="setup steps"
      className="border-border shrink-0 border-b px-3 py-2 md:w-40 md:border-r md:border-b-0 md:py-4"
    >
      <ol className="flex flex-wrap gap-x-1 gap-y-0.5 md:flex-col md:gap-1">
        {FIRST_RUN_STEPS.map((name, i) => {
          const row = cn(
            "rounded-control font-ui flex items-center gap-2 px-2 py-1.5 text-left text-xs md:w-full",
            i === index ? "bg-muted/40 text-foreground" : "text-muted-foreground"
          );
          const mark = (
            <span aria-hidden className={ticked(i) ? "text-foreground" : "text-muted-foreground"}>
              <TickMark checked={ticked(i)} />
            </span>
          );
          const label = <span className={cn(i !== index && "max-md:sr-only")}>{name}</span>;
          const reachedNote = ticked(i) && <span className="sr-only"> done</span>;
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
                  {label}
                  {reachedNote}
                </button>
              ) : (
                <span aria-current={i === index ? "step" : undefined} className={row}>
                  {mark}
                  {label}
                  {reachedNote}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
