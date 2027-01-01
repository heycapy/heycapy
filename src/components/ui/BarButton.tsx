import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type BarButtonProps = ComponentProps<"button"> & {
  // In the theme's own colour, for what matters most
  strong?: boolean;
};

// The buttons around a list: round or square by the look, with a border
export function BarButton({ strong = false, className, ...props }: BarButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "border-frame font-ui flex shrink-0 items-center justify-center gap-2 rounded-(--chip-radius) text-sm transition-colors",
        strong
          ? "bg-primary text-primary-foreground border-primary hover:opacity-90"
          : "border-border bg-background text-foreground hover:bg-muted",
        className
      )}
      {...props}
    />
  );
}
