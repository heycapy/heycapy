"use client";

import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { DETAIL_STRIP_HEIGHT_PX } from "./constants";

type EditorDrawerProps = { label: string; children: ReactNode };

// Rendered at the body so no transformed ancestor traps it; it sits on the details strip above the keyboard
export function EditorDrawer({ label, children }: EditorDrawerProps) {
  const inset = useKeyboardInset();
  return createPortal(
    <div
      data-editor-chrome
      role="group"
      aria-label={label}
      style={
        {
          "--keyboard-inset": `${inset}px`,
          "--strip-h": `${DETAIL_STRIP_HEIGHT_PX}px`,
        } as CSSProperties
      }
      className="bg-background border-border fixed inset-x-0 bottom-[calc(var(--keyboard-inset)+var(--strip-h))] z-40 max-h-[52dvh] overflow-y-auto rounded-t-2xl border-t p-4 shadow-lg"
    >
      {children}
    </div>,
    document.body
  );
}
