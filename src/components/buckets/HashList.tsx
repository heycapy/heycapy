import { useEffect } from "react";
import { cn } from "@/lib/utils";
import type { HashOption } from "@/lib/items/hash-token";

type HashListProps = {
  id: string;
  options: HashOption[];
  highlighted: number;
  bare?: boolean;
  onPick: (option: HashOption) => void;
  onHover: (index: number) => void;
};

export const hashOptionId = (listId: string, index: number) => `${listId}-${index}`;

function dayHint(date: string): string {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function hint(option: HashOption): string | null {
  if (option.kind === "when") return dayHint(option.date);
  if (option.kind === "time") return option.time;
  return option.required && !option.set ? "required" : null;
}

export function HashList({ id, options, highlighted, bare, onPick, onHover }: HashListProps) {
  useEffect(() => {
    document.getElementById(hashOptionId(id, highlighted))?.scrollIntoView({ block: "nearest" });
  }, [id, highlighted]);

  return (
    <ul
      id={id}
      role="listbox"
      aria-label="details"
      className={cn(
        "divide-border max-h-64 divide-y-(length:--menu-row-divider) overflow-y-auto",
        !bare && "border-border rounded-control bg-background border p-(--menu-inset)"
      )}
    >
      {options.map((option, index) => {
        const label = option.kind === "detail" ? option.name : option.label;
        const note = hint(option);
        return (
          <li
            key={`${option.kind}-${label}-${option.kind === "detail" ? option.id : ""}`}
            id={hashOptionId(id, index)}
            role="option"
            aria-selected={index === highlighted}
            // Keeps the cursor in the title instead of moving focus to the list
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(option);
            }}
            onPointerMove={() => onHover(index)}
            className={cn(
              "rounded-control font-ui flex cursor-pointer items-baseline justify-between gap-3 px-3 py-1.5 text-xs",
              index === highlighted ? "bg-(--selected-bg) text-(--selected-fg)" : "text-foreground"
            )}
          >
            <span className="truncate">{label}</span>
            {note && (
              <span
                className={cn(
                  "shrink-0",
                  option.kind === "detail" ? "text-destructive" : "text-muted-foreground"
                )}
              >
                {note}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
