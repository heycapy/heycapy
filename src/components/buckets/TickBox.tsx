"use client";

import { useState } from "react";
import { motion, useReducedMotionConfig } from "framer-motion";
import { useLookParts } from "@/components/looks/LookProvider";
import { cn } from "@/lib/utils";
import { TICK_POP } from "./constants";

type TickBoxProps = {
  title: string;
  checked: boolean;
  color: string;
  onToggle?: () => void;
};

export function TickBox({ title, checked, color, onToggle }: TickBoxProps) {
  const round = useLookParts().tickBox === "round";
  const [shown, setShown] = useState(checked);
  const [changed, setChanged] = useState(false);
  if (checked !== shown) {
    setShown(checked);
    setChanged(true);
  }
  const pop = !useReducedMotionConfig() && changed;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={title}
      disabled={!onToggle}
      onClick={onToggle}
      style={checked ? { color } : undefined}
      className={cn(
        "group/tick paper:h-[calc(2*var(--paper-cell))] flex shrink-0 items-center justify-center self-start disabled:cursor-default",
        round
          ? "hand-left:ml-0 hand-left:-mr-3 -ml-3 h-11 w-11"
          : "hand-left:ml-0 hand-left:-mr-1.5 hand-left:pr-1.5 hand-left:pl-2.5 -ml-1.5 h-10 pr-2.5 pl-1.5",
        !checked && "text-muted-foreground"
      )}
    >
      {round ? (
        <RoundTick checked={checked} hover={!checked && !!onToggle} pop={pop} />
      ) : (
        <PixelTick checked={checked} hover={!checked && !!onToggle} pop={pop} />
      )}
    </button>
  );
}

// The box drawn on its own for places that show a state, not a button: the look decides how it is drawn
export function TickMark({ checked }: { checked: boolean }) {
  const round = useLookParts().tickBox === "round";
  return round ? (
    <RoundTick checked={checked} hover={false} pop={false} />
  ) : (
    <PixelTick checked={checked} hover={false} pop={false} />
  );
}

type TickProps = { checked: boolean; hover: boolean; pop: boolean };

function PixelTick({ checked, hover, pop }: TickProps) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"

      aria-hidden
    >
      <path
        d="M1 0h12v1H1zM1 13h12v1H1zM0 1h1v12H0zM13 1h1v12h-1z"
        fill="currentColor"
        className={cn(
          "transition-opacity",
          !checked && "opacity-40",
          hover && "group-hover/tick:opacity-100"
        )}
      />
      <motion.path
        d="M4 4h6v6H4z"
        fill="currentColor"
        style={{ transformOrigin: "bottom", transformBox: "fill-box" }}
        initial={false}
        animate={checked ? { scaleY: TICK_POP.fill, opacity: 1 } : { scaleY: 0, opacity: 0 }}
        transition={{ duration: pop ? TICK_POP.duration : 0 }}
      />
    </svg>
  );
}

function RoundTick({ checked, hover, pop }: TickProps) {
  return (
    <motion.span
      aria-hidden
      initial={false}
      animate={{ scale: checked ? TICK_POP.box : 1 }}
      transition={{ duration: pop ? TICK_POP.duration : 0 }}
      className={cn(
        "flex size-5 items-center justify-center rounded-md border-2 border-current transition-colors",
        checked && "bg-current",
        hover && "group-hover/tick:text-foreground"
      )}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        className="stroke-background"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.path
          d="m4 12 5 5L20 6"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: pop ? TICK_POP.duration : 0 }}
        />
      </svg>
    </motion.span>
  );
}
