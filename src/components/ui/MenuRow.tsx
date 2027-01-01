"use client";

import { useEffect, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { MENU_CHOICE_HEIGHT, MENU_ROW_WIDTH, MENU_SURFACE, PANEL_ROW } from "./constants";
import { Icon } from "./Icon";
import { usePopover } from "./usePopover";

export type MenuChoice = { label: string; picked: boolean; onPick: () => void };

type MenuRowProps = {
  label: string;
  value: string;
  // a second, quieter line under the label
  note?: string;
  choices: MenuChoice[];
  // picking keeps the menu open, for choices that add up
  multi?: boolean;
  disabled?: boolean;
};

const ARROWS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
  const step = ARROWS[e.key];
  if (!step) return;
  e.preventDefault();
  const items = [...e.currentTarget.querySelectorAll("button")];
  const at = items.indexOf(document.activeElement as HTMLButtonElement);
  items[(at + step + items.length) % items.length]?.focus();
}

function RowText({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <>
      <span className="flex flex-1 flex-col py-1.5">
        <span>{label}</span>
        {note && <span className="text-muted-foreground text-xs">{note}</span>}
      </span>
      <span data-value className="text-muted-foreground min-w-0 text-right">
        {value}
      </span>
    </>
  );
}

// One setting as a row showing what is picked, like the phone app's menus
export function MenuRow({ label, value, note, choices, multi, disabled }: MenuRowProps) {
  const { open, setOpen, toggle, pos, positioning, portalTarget, triggerRef, popoverRef } =
    usePopover({
      alignEnd: true,
      width: MENU_ROW_WIDTH,
      height: choices.length * MENU_CHOICE_HEIGHT + 12,
    });

  useEffect(() => {
    if (!open) return;
    const menu = popoverRef.current;
    const first = menu?.querySelector<HTMLElement>('[aria-checked="true"]');
    (first ?? menu?.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
  }, [open, popoverRef]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggle}
        className={cn(PANEL_ROW, "disabled:opacity-50")}
      >
        <RowText label={label} value={value} note={note} />
        <Icon name="chevron-right" className="text-muted-foreground shrink-0 rotate-90" />
      </button>
      {open &&
        portalTarget &&
        createPortal(
          <div
            ref={popoverRef}
            role="menu"
            aria-label={label}
            data-popover
            onKeyDown={moveFocus}
            style={{ top: pos.top, left: pos.left, width: MENU_ROW_WIDTH }}
            className={cn(
              positioning,
              MENU_SURFACE,
              "z-[65] flex max-h-[60dvh] flex-col overflow-y-auto p-1.5"
            )}
          >
            {choices.map((choice) => (
              <button
                key={choice.label}
                type="button"
                role={multi ? "menuitemcheckbox" : "menuitemradio"}
                aria-checked={choice.picked}
                onClick={() => {
                  choice.onPick();
                  if (!multi) setOpen(false);
                }}
                className="font-ui hover:bg-muted rounded-control flex min-h-11 shrink-0 items-center gap-2 px-2.5 text-left text-sm"
              >
                <span className="w-4 shrink-0">{choice.picked && <Icon name="check" />}</span>
                {choice.label}
              </button>
            ))}
          </div>,
          portalTarget
        )}
    </>
  );
}

// The same row for someone who can only look
export function ValueRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={PANEL_ROW}>
      <RowText label={label} value={value} />
    </div>
  );
}
