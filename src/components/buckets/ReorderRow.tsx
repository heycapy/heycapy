import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Reorder, useDragControls } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  ROW_DROP_SPRING,
  ROW_HOLD_MS,
  ROW_HOLD_SLOP_PX,
  ROW_LIFT_SCALE,
  ROW_LIFT_VIBRATE_MS,
  ROW_SLIDE,
} from "./constants";

type ReorderRowProps = {
  id: number;
  color: string;
  onLift: () => void;
  onRelease: () => void;
  onDragEnd: () => void;
  children: ReactNode;
};

export function ReorderRow({ id, color, onLift, onRelease, onDragEnd, children }: ReorderRowProps) {
  const controls = useDragControls();
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const [lifted, setLifted] = useState(false);
  const moved = useRef(false);

  function cancelHold() {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  }

  // A row held but not moved never gets a drag end
  function release() {
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    setLifted(false);
    onRelease();
  }

  function onPointerDown(e: ReactPointerEvent) {
    if (e.button !== 0) return;
    const press = e.nativeEvent;
    cancelHold();
    moved.current = false;
    hold.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        hold.current = null;
        setLifted(true);
        moved.current = true;
        navigator.vibrate?.(ROW_LIFT_VIBRATE_MS);
        window.addEventListener("pointerup", release);
        window.addEventListener("pointercancel", release);
        onLift();
        controls.start(press);
      }, ROW_HOLD_MS),
    };
  }

  function onPointerMove(e: ReactPointerEvent) {
    const start = hold.current;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > ROW_HOLD_SLOP_PX)
      cancelHold();
  }

  return (
    <Reorder.Item
      as="span"
      value={id}
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      dragTransition={ROW_DROP_SPRING}
      transition={ROW_SLIDE}
      onDragEnd={onDragEnd}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      // Letting go of a moved row would otherwise open it; a click from the keyboard has no detail
      onClickCapture={(e) => moved.current && e.detail > 0 && e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      animate={{ scale: lifted ? ROW_LIFT_SCALE : 1 }}
      data-lifted={lifted || undefined}
      style={{ "--row-color": color } as CSSProperties}
      className={cn(
        "bg-background relative flex shrink-0 select-none [-webkit-touch-callout:none]",
        lifted &&
          "rounded-control z-10 cursor-grabbing bg-(--lift-bg) shadow-(--lift-shadow) outline-2 -outline-offset-2 outline-(--row-color) [outline-style:var(--lift-outline)]"
      )}
    >
      {children}
    </Reorder.Item>
  );
}
