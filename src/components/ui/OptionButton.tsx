"use client";

import { cn } from "@/lib/utils";
import { useLookParts } from "@/components/looks/LookProvider";
import type { ComponentProps } from "react";

interface OptionButtonProps extends ComponentProps<"button"> {
  active?: boolean;
  pill?: boolean;
  soft?: boolean;
  // Text with an icon, no shape around it
  plain?: boolean;
  // One part of a bar of choices
  segment?: boolean;
}

export function OptionButton({
  active = false,
  pill = false,
  soft = false,
  plain = false,
  segment = false,
  className,
  ...props
}: OptionButtonProps) {
  const raised = useLookParts().optionButton === "raised";
  if (segment) {
    return (
      <button
        type="button"
        data-segment
        aria-pressed={active}
        className={cn(
          "font-ui rounded-control focus-visible:outline-ring min-h-10 min-w-0 flex-1 px-1.5 text-center text-sm transition-colors disabled:opacity-40",
          active
            ? "bg-background text-foreground font-medium"
            : "text-muted-foreground hover:text-foreground",
          className
        )}
        {...props}
      />
    );
  }
  if (plain) {
    return (
      <button
        type="button"
        aria-pressed={active}
        className={cn(
          "font-ui text-muted-foreground hover:text-foreground rounded-control inline-flex min-h-11 items-center gap-2 text-sm transition-colors disabled:opacity-40",
          active && "text-foreground",
          className
        )}
        {...props}
      />
    );
  }
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "rounded-control font-ui border text-xs transition-[color,border-color,background-color,transform,box-shadow] disabled:opacity-40",
        raised ? "px-2.5 py-1.5" : "inline-flex min-h-(--control-h) items-center gap-1.5 px-3",
        raised &&
          (active
            ? "border-foreground bg-foreground text-background translate-x-[2px] translate-y-[2px]"
            : cn(
                "border-border/50 text-muted-foreground",
                "shadow-raised-sm",
                "hover:border-border hover:text-foreground",
                "active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              )),
        !raised &&
          !soft &&
          (active
            ? "border-foreground/25 bg-muted text-foreground"
            : "border-border/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground"),
        !raised &&
          soft &&
          (active
            ? "bg-primary text-primary-foreground border-transparent"
            : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground border-transparent"),
        (pill || soft) && "rounded-(--chip-radius)!",
        className
      )}
      {...props}
    />
  );
}
