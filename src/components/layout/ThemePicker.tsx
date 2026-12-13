"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { ARROW_STEP, THEME_GRID_CLASS, THEMES } from "./settings-constants";

type ThemePickerProps = {
  theme: string | undefined;
  onPick: (theme: string) => void;
};

export function ThemePicker({ theme, onPick }: ThemePickerProps) {
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const currentIndex = Math.max(
    0,
    THEMES.findIndex((t) => t.id === theme)
  );

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = ARROW_STEP[event.key];
    if (step === undefined) return;
    const next = index + step;
    if (next < 0 || next >= THEMES.length) return;
    event.preventDefault();
    tiles.current[next]?.focus();
  }

  return (
    <div role="group" aria-label="theme" className={cn("grid gap-2", THEME_GRID_CLASS)}>
      {THEMES.map((t, index) => (
        <button
          key={t.id}
          ref={(el) => {
            tiles.current[index] = el;
          }}
          type="button"
          aria-label={t.label}
          title={t.label}
          aria-pressed={index === currentIndex}
          tabIndex={index === currentIndex ? 0 : -1}
          onClick={() => onPick(t.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
          className={cn(
            "rounded-control border-foreground/25 flex h-7 overflow-hidden border outline-offset-2",
            "focus-visible:outline-foreground focus-visible:outline-2",
            index === currentIndex && "outline-foreground outline-2"
          )}
        >
          {[t.bg, t.fg, t.accent].map((color, i) => (
            <span
              key={i}
              aria-hidden
              className="h-full flex-1"
              style={{ backgroundColor: color }}
            />
          ))}
        </button>
      ))}
    </div>
  );
}
