"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { notify } from "@/components/ui/notify";
import { Modal, ModalHeader } from "@/components/ui/Modal";
import { TextButton } from "@/components/ui/TextButton";
import { useLook } from "@/components/looks/LookProvider";
import type { Look } from "@/components/looks/constants";
import { setLookAction } from "@/app/(app)/actions";
import { pickedThemeAction } from "@/app/(app)/guide-actions";
import { DEFAULT_LOOK, DEFAULT_THEME } from "@/constants";
import { cn } from "@/lib/utils";
import { ACCENT_BUTTONS, FIRST_RUN_STEP, type FirstRunStep } from "./settings-constants";
import { FirstRunLookStep } from "./FirstRunLookStep";
import { FirstRunThemeStep } from "./FirstRunThemeStep";

type LookPickerDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function LookPickerDialog({ open, onClose }: LookPickerDialogProps) {
  const look = useLook();
  const [shown, setShown] = useOptimistic(look);
  const [, startTransition] = useTransition();
  const { theme, setTheme } = useTheme();
  const [step, setStep] = useState<FirstRunStep>(FIRST_RUN_STEP.look);
  const lookStep = step === FIRST_RUN_STEP.look;

  function pick(next: Look) {
    startTransition(async () => {
      setShown(next);
      const result = await setLookAction(next);
      if (!result.ok) notify.error(result.error);
    });
  }

  function pickTheme(next: string) {
    setTheme(next);
    void pickedThemeAction();
  }

  function keepDefault() {
    if (lookStep) {
      if (shown !== DEFAULT_LOOK) pick(DEFAULT_LOOK);
      setStep(FIRST_RUN_STEP.theme);
      return;
    }
    if (theme !== DEFAULT_THEME) pickTheme(DEFAULT_THEME);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} label="set up heycapy" className="max-w-2xl">
      <div
        className={cn(
          "border-border bg-background rounded-panel border-frame flex max-h-[calc(92dvh-1.5rem)] flex-col overflow-hidden sm:max-h-[calc(88dvh-1.5rem)]",
          ACCENT_BUTTONS
        )}
      >
        <ModalHeader
          title="set up heycapy"
          context={`step ${lookStep ? 1 : 2} of 2`}
          onClose={onClose}
        />
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-4 py-4">
          {lookStep ? (
            <FirstRunLookStep look={shown} onPick={pick} />
          ) : (
            <FirstRunThemeStep theme={theme} look={shown} onPick={pickTheme} />
          )}
        </div>
        <div className="border-border flex shrink-0 items-center justify-between gap-2 border-t px-3 py-2.5">
          <div className="flex items-center gap-1">
            {!lookStep && (
              <TextButton variant="ghost" onClick={() => setStep(FIRST_RUN_STEP.look)}>
                back
              </TextButton>
            )}
            <TextButton variant="ghost" onClick={keepDefault}>
              keep default
            </TextButton>
          </div>
          <TextButton
            variant="primary"
            onClick={lookStep ? () => setStep(FIRST_RUN_STEP.theme) : onClose}
          >
            {lookStep ? "next" : "start"}
          </TextButton>
        </div>
      </div>
    </Modal>
  );
}
