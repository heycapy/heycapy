"use client";

import { TickMark } from "@/components/buckets/TickBox";
import { SidePanel } from "@/components/ui/SidePanel";
import { TextButton } from "@/components/ui/TextButton";
import { ACCENT_BUTTONS } from "@/components/layout/settings-constants";
import { cn } from "@/lib/utils";
import type { GuideState, GuideTask } from "@/lib/guide/guide";

type GuidePanelProps = {
  open: boolean;
  guide: GuideState;
  onClose: () => void;
  onHint: (task: GuideTask) => void;
  onHiddenChange: (hidden: boolean) => void;
};

export function GuidePanel({ open, guide, onClose, onHint, onHiddenChange }: GuidePanelProps) {
  const doneCount = guide.tasks.filter((task) => task.done).length;
  const earned = guide.tasks.reduce((sum, task) => sum + task.earned, 0);
  const total = guide.tasks.reduce((sum, task) => sum + task.credits, 0);

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title="getting started"
      narrow="dialog"
      className={cn(ACCENT_BUTTONS)}
    >
      <div className="flex flex-col gap-1 border-b px-4 py-3">
        <p className="text-muted-foreground font-ui text-2xs leading-snug">
          a few things to try. each one ticks itself once you&apos;ve done it
          {guide.paysCredits && " and gives you capy credits"}.
        </p>
        <div className="font-ui flex items-center justify-between gap-3 text-xs">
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
      <ul className="flex flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-2">
        {guide.tasks.map((task) => {
          // a done task shows what it paid, which can differ from its price on older accounts
          const credits = !guide.paysCredits ? 0 : task.done ? task.earned : task.credits;
          return (
            <li
              key={task.key}
              aria-label={task.title}
              data-done={task.done}
              className="font-ui flex min-h-9 items-center gap-3 text-xs"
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
      {doneCount < guide.tasks.length && (
        <div className="font-ui text-2xs flex items-center justify-between gap-3 border-t px-4 py-2">
          <p className="text-muted-foreground">
            {guide.hidden ? "only in your menu for now" : "it stays in your menu"}
          </p>
          <TextButton onClick={() => onHiddenChange(!guide.hidden)} className="shrink-0">
            {guide.hidden ? "show in header" : "hide from header"}
          </TextButton>
        </div>
      )}
    </SidePanel>
  );
}
