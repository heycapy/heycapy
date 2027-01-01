import { cn } from "@/lib/utils";
import { PILE_DOTS } from "./constants";

// The open bucket in front, the next ones behind it
export function BucketPile({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden className="flex items-center">
      {colors.slice(0, PILE_DOTS.length).map((color, index) => (
        <span
          key={index}
          className={cn("rounded-(--dot-radius)", PILE_DOTS[index])}
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}
