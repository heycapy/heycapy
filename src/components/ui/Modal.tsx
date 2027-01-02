"use client";

import { useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { CloseButton } from "./CloseButton";
import { Icon } from "./Icon";
import { useHand, useLookParts } from "@/components/looks/LookProvider";
import { HAND } from "@/constants";
import {
  DRAWER_DIM,
  DRAWER_DIM_FADE,
  MODAL_LAYERS,
  MODAL_PANELS,
  MODAL_PANEL_SELECTOR,
  POPOVER_SELECTOR,
  HANDLES_ESCAPE_SELECTOR,
  PANEL_HEADER,
  type ModalLayer,
  type ModalVariant,
} from "./constants";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  variant?: ModalVariant;
  layer?: ModalLayer;
  // stays on the left whichever hand someone uses, next to the button that opens it
  from?: "left";
  // false keeps the modal open on a tap outside it, so only its own buttons and Escape close it
  dismissOnOutside?: boolean;
  // only when the title shown isn't the name a screen reader should hear
  label?: string;
  className?: string;
  onExitComplete?: () => void;
  children: ReactNode;
};

function focusedElement() {
  if (typeof document === "undefined") return null;
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

// a panel taking another's place appears there at once, the old one leaving unseen beneath it
function panelShowing(side: "left" | "right") {
  if (typeof document === "undefined") return false;
  return document.querySelector(`.side-dock[data-side="${side}"]`) !== null;
}

// Radix locks the page behind (iOS Safari included), keeps focus inside, closes on Escape
// and gives focus back to whatever had it before
export function Modal({
  open,
  onClose,
  variant = "dialog",
  layer = "base",
  from,
  dismissOnOutside = true,
  label,
  className,
  onExitComplete,
  children,
}: ModalProps) {
  const panel = MODAL_PANELS[variant];
  const side = variant === "side";
  const left = useHand() === HAND.left;
  const slidesFromLeft = (side && from === "left") || (left && (side || variant === "sheet"));
  const panelStart = slidesFromLeft ? { ...panel.initial, x: "-100%" } : panel.initial;
  const z = MODAL_LAYERS[layer];
  const edge = slidesFromLeft ? "left" : "right";
  const takesOver = () => side && panelShowing(edge);
  const [replacing, setReplacing] = useState(() => open && takesOver());
  // Radix only gives focus back to its own Trigger, and these open from our buttons
  const [returnTo, setReturnTo] = useState(() => (open ? focusedElement() : null));
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setReturnTo(focusedElement());
      setReplacing(takesOver());
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()} modal={!side}>
      <AnimatePresence onExitComplete={onExitComplete}>
        {open && (
          <Dialog.Portal forceMount>
            {!side && (
              <Dialog.Overlay asChild forceMount>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: variant === "page" ? 0 : variant === "drawer" ? DRAWER_DIM : 0.45,
                  }}
                  exit={{ opacity: 0 }}
                  transition={variant === "drawer" ? DRAWER_DIM_FADE : { duration: 0.12 }}
                  className={cn("fixed inset-0 bg-black", z.overlay)}
                />
              </Dialog.Overlay>
            )}
            <Dialog.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onInteractOutside={side || !dismissOnOutside ? (e) => e.preventDefault() : undefined}
              onEscapeKeyDown={(e) => {
                // Escape closes an open picker or suggestion list first, not the whole modal
                if (
                  document.querySelector(`${MODAL_PANEL_SELECTOR} ${POPOVER_SELECTOR}`) ||
                  document.activeElement?.closest(HANDLES_ESCAPE_SELECTOR)
                )
                  e.preventDefault();
                if (side && !document.activeElement?.closest(MODAL_PANEL_SELECTOR))
                  e.preventDefault();
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                // something focused while this closed (a guide hint pointing at the add box) keeps it
                const active = document.activeElement;
                if (active && active !== document.body) return;
                if (returnTo?.isConnected) returnTo.focus();
              }}
              {...(label ? { "aria-labelledby": undefined, "aria-label": label } : {})}
            >
              <motion.div
                initial={replacing ? false : panelStart}
                animate={panel.animate}
                exit={panelStart}
                transition={panel.transition}
                data-modal-panel
                data-from={from}
                data-side={edge}
                // the drawer's holder covers the screen, so a tap on its empty part is a tap outside
                onClick={
                  variant === "drawer"
                    ? (e) => e.target === e.currentTarget && onClose()
                    : undefined
                }
                className={cn(panel.className, z.panel, className)}
              >
                {children}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

type ModalTitleProps = { className?: string; children: ReactNode };

export function ModalTitle({ className, children }: ModalTitleProps) {
  return (
    <Dialog.Title className={cn("font-display min-w-0 truncate text-xs", className)}>
      {children}
    </Dialog.Title>
  );
}

type ModalHeaderProps = {
  title: ReactNode;
  context?: string;
  onClose: () => void;
  plain?: boolean;
  onBack?: () => void;
};

export function ModalHeader({ title, context, onClose, plain, onBack }: ModalHeaderProps) {
  const { panelHeader } = useLookParts();
  if (plain) {
    return (
      <div className={PANEL_HEADER}>
        {onBack && (
          <button
            type="button"
            aria-label="back"
            data-panel-back
            onClick={onBack}
            className="text-muted-foreground hover:text-foreground focus-visible:outline-ring rounded-control -my-2 -mr-2.5 -ml-3.5 flex size-11 shrink-0 items-center justify-center"
          >
            <Icon name="chevron-left" />
          </button>
        )}
        <ModalTitle className="font-ui flex-1 text-xl font-semibold">
          {title}
          {context && <span className="text-muted-foreground text-sm font-normal"> {context}</span>}
        </ModalTitle>
        <CloseButton type="button" onClick={onClose} />
      </div>
    );
  }
  const inverted = panelHeader === "inverted";
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-between gap-2",
        inverted
          ? "bg-foreground text-background px-3 py-1.5"
          : "bg-card border-border border-b-frame min-h-10 pr-2 pl-3"
      )}
    >
      <ModalTitle>
        {title}
        {context && <span className="text-muted-foreground"> {context}</span>}
      </ModalTitle>
      <CloseButton
        type="button"
        variant={inverted ? "inverted" : "default"}
        className={cn(!inverted && "px-1")}
        onClick={onClose}
      />
    </div>
  );
}
