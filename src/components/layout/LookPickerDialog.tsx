"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { notify } from "@/components/ui/notify";
import { Modal, ModalHeader } from "@/components/ui/Modal";
import { TextButton } from "@/components/ui/TextButton";
import { useHand, useLook, usePreviewAppearance } from "@/components/looks/LookProvider";
import type { Hand, Look } from "@/components/looks/constants";
import { setHandAction, setLookAction } from "@/app/(app)/actions";
import { pickedThemeAction } from "@/app/(app)/guide-actions";
import { DEFAULT_LOOK, DEFAULT_THEME } from "@/constants";
import { DEFAULT_APPEARANCE } from "@/lib/account/constants";
import { cn } from "@/lib/utils";
import {
  ACCENT_BUTTONS,
  FIRST_RUN_STEP,
  FIRST_RUN_STEPS,
  HAND_OPTIONS,
  THEMES,
  type FirstRunStep,
} from "./settings-constants";
import { FirstRunDoneStep } from "./FirstRunDoneStep";
import { FirstRunHandStep } from "./FirstRunHandStep";
import { FirstRunLookStep } from "./FirstRunLookStep";
import { FirstRunPreview } from "./FirstRunPreview";
import { FirstRunProgress } from "./FirstRunProgress";
import { FirstRunSteps } from "./FirstRunSteps";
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
  const hand = useHand();
  const previewAppearance = usePreviewAppearance();
  const { theme, setTheme } = useTheme();
  const [step, setStep] = useState<FirstRunStep>(FIRST_RUN_STEP.look);
  // The furthest step reached stays ticked when someone goes back, so a pick isn't made to look undone
  const [reached, setReached] = useState(0);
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

  function pickHand(next: Hand) {
    startTransition(async () => {
      previewAppearance({ hand: next });
      const result = await setHandAction(next);
      if (!result.ok) notify.error(result.error);
    });
  }

  function go(next: FirstRunStep) {
    const nextIndex = FIRST_RUN_STEPS.indexOf(next);
    setStep(next);
    setReached((current) =>
      Math.max(current, nextIndex === -1 ? FIRST_RUN_STEPS.length : nextIndex)
    );
  }

  function goTo(offset: number) {
    go(FIRST_RUN_STEPS[index + offset] ?? step);
  }

  function goBack() {
    go(
      finished ? FIRST_RUN_STEPS[FIRST_RUN_STEPS.length - 1] : (FIRST_RUN_STEPS[index - 1] ?? step)
    );
  }

  function keepDefaultLook() {
    if (shown !== DEFAULT_LOOK) pick(DEFAULT_LOOK);
    goTo(1);
  }

  function keepDefaultTheme() {
    if (theme !== DEFAULT_THEME) pickTheme(DEFAULT_THEME);
    goTo(1);
  }

  function keepDefaultHand() {
    if (hand !== DEFAULT_APPEARANCE.hand) pickHand(DEFAULT_APPEARANCE.hand);
    goTo(1);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      label="set up heycapy"
      dismissOnOutside={false}
      className="max-w-4xl"
    >
      <div
        className={cn(
          "border-border bg-background rounded-panel border-frame flex max-h-[calc(92dvh-1.5rem)] flex-col overflow-hidden sm:max-h-[calc(88dvh-1.5rem)]",
          ACCENT_BUTTONS
        )}
      >
        <ModalHeader title="set up heycapy" onClose={onClose} />
        <FirstRunProgress
          step={finished ? FIRST_RUN_STEPS.length + 1 : index + 1}
          total={FIRST_RUN_STEPS.length}
        />
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          <FirstRunSteps step={step} reached={reached} onGo={go} />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 md:px-6">
            {step === FIRST_RUN_STEP.look && (
              <FirstRunLookStep look={shown} onPick={pick} onKeepDefault={keepDefaultLook} />
            )}
            {step === FIRST_RUN_STEP.theme && (
              <FirstRunThemeStep
                theme={theme}
                onPick={pickTheme}
                onKeepDefault={keepDefaultTheme}
              />
            )}
            {step === FIRST_RUN_STEP.hand && (
              <FirstRunHandStep hand={hand} onPick={pickHand} onKeepDefault={keepDefaultHand} />
            )}
            {last && (
              <FirstRunNotificationsStep
                pushOn={pushOn}
                onPushChange={setPushOn}
                onSkip={() => go(FIRST_RUN_STEP.done)}
              />
            )}
            {finished && (
              <FirstRunDoneStep
                look={shown}
                theme={THEMES.find((t) => t.id === theme)?.label ?? DEFAULT_THEME}
                hand={HAND_OPTIONS.find((o) => o.value === hand)?.label ?? hand}
                pushOn={pushOn}
              />
            )}
          </div>
          <div className="hidden lg:flex">
            <FirstRunPreview look={shown} />
          </div>
        </div>
        <div className="border-border flex shrink-0 items-center justify-between gap-2 border-t px-3 py-2.5">
          {index > 0 || finished ? (
            <TextButton variant="ghost" onClick={goBack}>
              back
            </TextButton>
          ) : (
            <span />
          )}
          {finished ? (
            <TextButton variant="primary" onClick={onClose}>
              start
            </TextButton>
          ) : (
            <TextButton
              variant="primary"
              disabled={last && !pushOn}
              onClick={last ? () => go(FIRST_RUN_STEP.done) : () => goTo(1)}
            >
              {last ? "done" : "next"}
            </TextButton>
          )}
        </div>
      </div>
    </Modal>
  );
}
