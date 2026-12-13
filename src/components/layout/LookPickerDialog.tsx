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
import {
  ACCENT_BUTTONS,
  FIRST_RUN_STEP,
  FIRST_RUN_STEPS,
  type FirstRunStep,
} from "./settings-constants";
import { FirstRunDoneStep } from "./FirstRunDoneStep";
import { FirstRunLookStep } from "./FirstRunLookStep";
import { FirstRunNotificationsStep } from "./FirstRunNotificationsStep";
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
  const [pushOn, setPushOn] = useState(false);
  const index = FIRST_RUN_STEPS.indexOf(step);
  const finished = step === FIRST_RUN_STEP.done;
  const last = step === FIRST_RUN_STEP.notifications;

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

  function goTo(offset: number) {
    setStep(FIRST_RUN_STEPS[index + offset] ?? step);
  }

  function keepDefault() {
    if (step === FIRST_RUN_STEP.look && shown !== DEFAULT_LOOK) pick(DEFAULT_LOOK);
    if (step === FIRST_RUN_STEP.theme && theme !== DEFAULT_THEME) pickTheme(DEFAULT_THEME);
    goTo(1);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      label="set up heycapy"
      dismissOnOutside={false}
      className="max-w-2xl"
    >
      <div
        className={cn(
          "border-border bg-background rounded-panel border-frame flex max-h-[calc(92dvh-1.5rem)] flex-col overflow-hidden sm:max-h-[calc(88dvh-1.5rem)]",
          ACCENT_BUTTONS
        )}
      >
        <ModalHeader
          title="set up heycapy"
          context={finished ? "all set" : `step ${index + 1} of ${FIRST_RUN_STEPS.length}`}
          onClose={onClose}
        />
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-4 py-4">
          {step === FIRST_RUN_STEP.look && <FirstRunLookStep look={shown} onPick={pick} />}
          {step === FIRST_RUN_STEP.theme && (
            <FirstRunThemeStep theme={theme} look={shown} onPick={pickTheme} />
          )}
          {last && <FirstRunNotificationsStep onPushChange={setPushOn} />}
          {finished && <FirstRunDoneStep />}
        </div>
        <div className="border-border flex shrink-0 items-center justify-between gap-2 border-t px-3 py-2.5">
          <div className="flex items-center gap-1">
            {index > 0 && (
              <TextButton variant="ghost" onClick={() => goTo(-1)}>
                back
              </TextButton>
            )}
            {!finished && (
              <TextButton variant="ghost" onClick={last ? onClose : keepDefault}>
                {last ? "skip for now" : "keep default"}
              </TextButton>
            )}
          </div>
          {finished ? (
            <TextButton variant="primary" onClick={onClose}>
              start
            </TextButton>
          ) : (
            <TextButton
              variant="primary"
              disabled={last && !pushOn}
              onClick={last ? () => setStep(FIRST_RUN_STEP.done) : () => goTo(1)}
            >
              {last ? "done" : "next"}
            </TextButton>
          )}
        </div>
      </div>
    </Modal>
  );
}
