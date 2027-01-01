import { useEffect, useRef, type ReactNode } from "react";
import { Reorder, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { KeyHint } from "@/components/ui/KeyHint";
import { useLayoutStore } from "@/store/layout";
import { useUIStore } from "@/store/ui";
import { cn } from "@/lib/utils";
import { BUCKET_ACTIONS } from "@/lib/keybinds/constants";
import type { KeybindActionId } from "@/lib/keybinds/constants";
import type { ViewerBucket } from "@/lib/buckets/access";
import { bucketColor } from "./bucket-color";
import { BucketDot } from "./BucketDot";
import { ReorderRow } from "./ReorderRow";
import type { BucketCounts, Count } from "./bucket-counts";
import type { BucketOrder } from "./useBucketOrder";

const BUCKET_NUMBER_ACTIONS = BUCKET_ACTIONS.map((a) => a.id);

type RowProps = {
  label: string;
  mark: ReactNode;
  count?: Count;
  active?: boolean;
  hint?: KeybindActionId;
  onClick: () => void;
};

function Row({ label, mark, count, active = false, hint, onClick }: RowProps) {
  const late = count !== undefined && count.late > 0;
  const name = count
    ? `${label}, ${count.open} open${late ? `, ${count.late} late` : ""}`
    : undefined;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-control font-ui flex min-h-11 w-full min-w-0 items-center gap-3 px-3 text-left text-sm transition-colors",
        active
          ? "bg-muted text-foreground font-medium"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      <span aria-hidden className="flex w-4 shrink-0 justify-center">
        {mark}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint && <KeyHint action={hint} />}
      {count !== undefined && count.open > 0 && (
        <span className={cn("text-xs font-normal", late && "text-destructive")}>{count.open}</span>
      )}
    </button>
  );
}

const NONE: Count = { open: 0, late: 0 };

type BucketListProps = BucketOrder & {
  buckets: ViewerBucket[];
  // null while today is open
  activeId: number | null;
  counts: BucketCounts | null;
  onClose: () => void;
};

export function BucketList({
  buckets,
  activeId,
  counts,
  order,
  setOrder,
  saveOrder,
  onClose,
}: BucketListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const setSearchOpen = useLayoutStore((s) => s.setSearchOpen);
  const openToday = useUIStore((s) => s.openToday);
  const setActiveBucketId = useUIStore((s) => s.setActiveBucketId);
  const openCreateBucket = useUIStore((s) => s.openCreateBucket);
  const byId = new Map(buckets.map((b) => [b.id, b]));

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const open = list.querySelector<HTMLElement>('[aria-current="page"]');
    open?.focus({ preventScroll: true });
    open?.scrollIntoView({ block: "nearest" });
    const hold = (e: TouchEvent) => dragging.current && e.preventDefault();
    list.addEventListener("touchmove", hold, { passive: false });
    return () => list.removeEventListener("touchmove", hold);
  }, []);

  function pick(action: () => void) {
    onClose();
    action();
  }

  return (
    <motion.div
      ref={listRef}
      layoutScroll
      className="flex min-h-0 flex-col overflow-y-auto overscroll-contain"
    >
      <Row
        label="search"
        mark={<Icon name="search" />}
        hint="search"
        onClick={() => pick(() => setSearchOpen(true))}
      />
      <Row
        label="today"
        mark={<BucketDot />}
        count={counts?.today}
        active={activeId === null}
        hint="today"
        onClick={() => pick(openToday)}
      />
      <Reorder.Group
        as="div"
        axis="y"
        values={order}
        onReorder={setOrder}
        className="flex shrink-0 flex-col"
      >
        {order.map((id, index) => {
          const bucket = byId.get(id);
          if (!bucket) return null;
          return (
            <ReorderRow
              key={id}
              id={id}
              color={bucketColor(bucket.colorIndex)}
              onLift={() => (dragging.current = true)}
              onRelease={() => (dragging.current = false)}
              onDragEnd={() => void saveOrder()}
            >
              <Row
                label={bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name}
                mark={<BucketDot colorIndex={bucket.colorIndex} />}
                count={counts ? (counts.buckets.get(id) ?? NONE) : undefined}
                active={id === activeId}
                hint={BUCKET_NUMBER_ACTIONS[index]}
                onClick={() => pick(() => setActiveBucketId(id))}
              />
            </ReorderRow>
          );
        })}
      </Reorder.Group>
      <Row label="new bucket" mark={<Icon name="plus" />} onClick={() => pick(openCreateBucket)} />
    </motion.div>
  );
}
