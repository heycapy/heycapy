"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { ARROW_STEP, THEME_GRID_CLASS, THEMES } from "./settings-constants";

type ThemePickerProps = {
  theme: string | undefined;
  onPick: (theme: string) => void;
  // a shorter row with the names shown, instead of every theme as a bare swatch
  themes?: readonly (typeof THEMES)[number][];
};

export function ThemePicker({ theme, onPick, themes = THEMES }: ThemePickerProps) {
  const named = themes !== THEMES;
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const currentIndex = Math.max(
    0,
    themes.findIndex((t) => t.id === theme)
  );

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = ARROW_STEP[event.key];
    if (step === undefined) return;
    const next = index + step;
    if (next < 0 || next >= themes.length) return;
    event.preventDefault();
    tiles.current[next]?.focus();
  }

  return (
    <div
      role="group"
      aria-label="theme"
      className={cn("grid gap-2", named ? "grid-cols-2 sm:grid-cols-3" : THEME_GRID_CLASS)}
    >
      {themes.map((t, index) => (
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
            "rounded-control border-foreground/25 flex overflow-hidden border outline-offset-2",
            "focus-visible:outline-foreground focus-visible:outline-2",
            named ? "flex-col gap-1.5 p-1.5 text-left" : "h-7",
            index === currentIndex && "outline-foreground outline-2"
          )}
        >
          <span aria-hidden className={cn("flex w-full", named ? "h-7" : "h-full")}>
            {[t.bg, t.fg, t.accent].map((color, i) => (
              <span key={i} className="h-full flex-1" style={{ backgroundColor: color }} />
            ))}
          </span>
          {named && <span className="text-foreground font-ui px-0.5 text-xs">{t.label}</span>}
        </button>
      ))}
    </div>
  );
}
