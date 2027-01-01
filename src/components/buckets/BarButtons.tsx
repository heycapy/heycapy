import type { ComponentProps } from "react";
import { BarButton } from "@/components/ui/BarButton";
import { Icon } from "@/components/ui/Icon";
import { KeyHint } from "@/components/ui/KeyHint";
import { Sprite } from "@/components/capy/Sprite";
import { useBottomBar } from "@/components/looks/LookProvider";
import { BAR_ADD, BAR_BUCKET } from "@/constants";
import { cn } from "@/lib/utils";
import { BucketDot } from "./BucketDot";
import { BucketPile } from "./BucketPile";

type BucketButtonProps = ComponentProps<"button"> & {
  name: string;
  // Left out for today
  colorIndex?: number;
  pile: readonly string[];
};

export function BucketButton({ name, colorIndex, pile, className, ...props }: BucketButtonProps) {
  const { barBucket } = useBottomBar();
  if (barBucket === BAR_BUCKET.icon) {
    return (
      <BarButton className={cn("h-12 min-w-12 px-2.5", className)} {...props}>
        <BucketPile colors={pile} />
      </BarButton>
    );
  }
  return (
    <BarButton
      className={cn(
        "h-12 min-w-0 shrink px-4",
        barBucket === BAR_BUCKET.wide ? "flex-1 justify-start" : "max-w-56",
        className
      )}
      {...props}
    >
      <BucketDot colorIndex={colorIndex} />
      <span className="truncate">{name}</span>
    </BarButton>
  );
}

export function SearchButton(props: ComponentProps<"button">) {
  return (
    <BarButton aria-label="search" className="h-12 min-w-12 gap-0" {...props}>
      <Icon name="search" />
      <KeyHint action="search" className="ml-1.5" />
    </BarButton>
  );
}

export function CapyButton({ className, ...props }: ComponentProps<"button">) {
  const { barCapy } = useBottomBar();
  if (!barCapy) return null;
  return (
    <BarButton
      aria-label="chat with capy"
      className={cn("h-12 min-w-12 gap-0", className)}
      {...props}
    >
      <Sprite id="capy-idle-blink" size={32} still />
      <KeyHint action="capy" className="mr-3" />
    </BarButton>
  );
}

// Alone in the bar it is always wide
export function AddButton({
  alone = false,
  ...props
}: ComponentProps<"button"> & { alone?: boolean }) {
  const { barAdd, barSearch, barCapy } = useBottomBar();
  const wide = barAdd === BAR_ADD.wide || alone;
  // A phone has no room for both words beside everything else
  const crowded = barSearch && barCapy && !alone;
  return (
    <BarButton
      strong
      aria-label="add item"
      className={cn(
        "h-12 font-medium",
        wide ? "min-w-28 flex-1 px-4 whitespace-nowrap" : "min-w-12",
        wide && crowded && "max-sm:min-w-20"
      )}
      {...props}
    >
      <Icon name="plus" />
      {wide && (
        <span>
          add<span className={cn(crowded && "max-sm:hidden")}> item</span>
        </span>
      )}
      <KeyHint action="quick-add" />
    </BarButton>
  );
}
