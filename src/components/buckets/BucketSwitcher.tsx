import { useEffect, useRef, useState } from "react";
import { BarButton } from "@/components/ui/BarButton";
import { BottomDrawer } from "@/components/ui/Drawer";
import { MENU_SURFACE } from "@/components/ui/constants";
import { ModalTitle } from "@/components/ui/Modal";
import { MOBILE_MEDIA_QUERY } from "@/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import type { ViewerBucket } from "@/lib/buckets/access";
import { BucketDot } from "./BucketDot";
import { BucketList } from "./BucketList";
import { useBucketCounts } from "./useBucketCounts";
import type { BucketOrder } from "./useBucketOrder";

type BucketSwitcherProps = {
  buckets: ViewerBucket[];
  // null while today is open
  active: ViewerBucket | null;
  order: BucketOrder;
};

export function BucketSwitcher({ buckets, active, order }: BucketSwitcherProps) {
  const [open, setOpen] = useState(false);
  const phone = useMediaQuery(MOBILE_MEDIA_QUERY);
  const counts = useBucketCounts();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const floating = open && !phone;
  const name = active ? (active.icon ? `${active.icon} ${active.name}` : active.name) : "today";

  useEffect(() => {
    if (!floating) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [floating]);

  const list = (
    <BucketList
      buckets={buckets}
      activeId={active?.id ?? null}
      counts={counts}
      {...order}
      onClose={() => {
        setOpen(false);
        buttonRef.current?.focus();
      }}
    />
  );

  return (
    <div ref={rootRef} className="relative flex min-w-12 shrink">
      <BarButton
        ref={buttonRef}
        aria-label={`${name}, switch bucket`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="h-12 max-w-56 min-w-0 shrink px-4"
      >
        <BucketDot colorIndex={active?.colorIndex} />
        <span className="truncate">{name}</span>
      </BarButton>
      {floating && (
        <nav
          aria-label="buckets"
          className={cn(
            MENU_SURFACE,
            "hand-left:right-0 hand-left:left-auto absolute bottom-full left-0 z-30 mb-2 flex max-h-[min(70dvh,32rem)] w-72 flex-col"
          )}
        >
          {list}
        </nav>
      )}
      <BottomDrawer
        open={open && phone}
        onClose={() => setOpen(false)}
        label="buckets"
        header={<ModalTitle className="sr-only">buckets</ModalTitle>}
        className="max-h-[80%]"
      >
        <nav
          aria-label="buckets"
          className="flex min-h-0 flex-col px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
          {list}
        </nav>
      </BottomDrawer>
    </div>
  );
}
