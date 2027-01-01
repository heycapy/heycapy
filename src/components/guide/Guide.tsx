"use client";

import { TickMark } from "@/components/buckets/TickBox";
import { PANEL_ROWS } from "@/components/ui/constants";
import { TextButton } from "@/components/ui/TextButton";
import { cn } from "@/lib/utils";
import type { GuideState, GuideTask } from "@/lib/guide/guide";

type GuideProps = {
  guide: GuideState;
  onHint: (task: GuideTask) => void;
};

export function Guide({ guide, onHint }: GuideProps) {
  const doneCount = guide.tasks.filter((task) => task.done).length;
  const earned = guide.tasks.reduce((sum, task) => sum + task.earned, 0);
  const total = guide.tasks.reduce((sum, task) => sum + task.credits, 0);

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground font-ui text-xs leading-snug">
          a few things to try. each one ticks itself once you&apos;ve done it
          {guide.paysCredits && " and gives you capy credits"}.
        </p>
        <div className="font-ui flex items-center justify-between gap-3 text-sm">
          <p className="text-foreground">
            {doneCount} of {guide.tasks.length} done
          </p>
          {guide.paysCredits && (
            <p className="text-primary" aria-label="credits earned">
              {earned} / {total} credits
            </p>
          )}
        </div>
      </div>
      <ul className={PANEL_ROWS}>
        {guide.tasks.map((task) => {
          // a done task shows what it paid, which can differ from its price on older accounts
          const credits = !guide.paysCredits ? 0 : task.done ? task.earned : task.credits;
          return (
            <li
              key={task.key}
              aria-label={task.title}
              data-done={task.done}
              className="font-ui flex min-h-12 items-center gap-3 py-1 text-sm"
            >
              <span
                aria-hidden
                className={cn("shrink-0", task.done ? "text-primary" : "text-muted-foreground")}
              >
                <TickMark checked={task.done} />
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1",
                  task.done ? "text-muted-foreground line-through" : "text-foreground"
                )}
              >
                {task.title}
              </span>
              {credits > 0 && (
                <span
                  className={cn("shrink-0", task.done ? "text-muted-foreground" : "text-primary")}
                >
                  +{credits}
                </span>
              )}
              <TextButton onClick={() => onHint(task)} className="min-h-7 shrink-0">
                hint
              </TextButton>
            </li>
          );
        })}
      </ul>
    </>
  );
}
