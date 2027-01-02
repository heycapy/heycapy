"use client";

import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import type { HashOption } from "@/lib/items/hash-token";
import { cn } from "@/lib/utils";
import { DETAIL_STRIP_HEIGHT_PX } from "./constants";

type DetailStripProps = {
  options: HashOption[];
  onPick: (option: HashOption) => void;
  onHash?: () => void;
};

const CHIP = "font-ui h-11 shrink-0 rounded-(--chip-radius) border px-4 text-sm whitespace-nowrap";

function chipLabel(option: HashOption): string {
  if (option.kind === "detail") return option.required ? `${option.name} · required` : option.name;
  return option.label;
}

// Taps never take the focus, so the keyboard stays up and the cursor stays in the title
export function DetailStrip({ options, onPick, onHash }: DetailStripProps) {
  const inset = useKeyboardInset();
  return createPortal(
    <div
      data-editor-chrome
      role="toolbar"
      aria-label="quick details"
      onPointerDown={(e) => e.preventDefault()}
      style={
        {
          "--keyboard-inset": `${inset}px`,
          "--strip-h": `${DETAIL_STRIP_HEIGHT_PX}px`,
        } as CSSProperties
      }
      className="bg-muted border-border fixed inset-x-0 bottom-(--keyboard-inset) z-50 flex h-(--strip-h) items-center gap-2 overflow-x-auto border-t px-3 sm:hidden"
    >
      {onHash && (
        <button
          type="button"
          aria-label="all details"
          onClick={onHash}
          className={cn(CHIP, "bg-primary text-primary-foreground border-primary font-bold")}
        >
          #
        </button>
      )}
      {options.map((option) => (
        <button
          key={`${option.kind}-${option.kind === "detail" ? option.id : option.label}`}
          type="button"
          onClick={() => onPick(option)}
          className={cn(
            CHIP,
            option.kind === "detail" && option.required
              ? "border-destructive text-destructive border-dashed"
              : "border-border bg-background"
          )}
        >
          {chipLabel(option)}
        </button>
      ))}
    </div>,
    document.body
  );
}
