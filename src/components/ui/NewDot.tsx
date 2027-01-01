import { cn } from "@/lib/utils";

export function NewDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("bg-primary size-1.5 shrink-0 rounded-(--dot-radius)", className)}
    />
  );
}
