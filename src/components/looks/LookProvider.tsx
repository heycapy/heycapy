"use client";

import { createContext, use, useEffect, useOptimistic, type ReactNode } from "react";
import { MotionConfig, useReducedMotion } from "framer-motion";
import { DEFAULT_APPEARANCE } from "@/lib/account/constants";
import {
  LOOK_PARTS,
  type BucketSort,
  type ControlSize,
  type Hand,
  type Look,
  type TextSize,
  type TickSound,
} from "./constants";

type Appearance = {
  look: Look;
  controlSize: ControlSize;
  tickSound: TickSound;
  reduceMotion: boolean;
  textSize: TextSize;
  hand: Hand;
  simpleView: boolean;
  bucketSort: BucketSort;
};

const LookContext = createContext<Appearance>(DEFAULT_APPEARANCE);
const PreviewContext = createContext<(change: Partial<Appearance>) => void>(() => {});

export function LookProvider({
  children,
  ...appearance
}: Partial<Appearance> & { look: Look; children: ReactNode }) {
  const [value, preview] = useOptimistic(
    { ...use(LookContext), ...appearance },
    (current, change: Partial<Appearance>) => ({ ...current, ...change })
  );

  const deviceStill = useReducedMotion() === true;
  const still = value.reduceMotion || deviceStill;

  useEffect(() => {
    if (value.reduceMotion) document.documentElement.dataset.motion = "reduce";
    else delete document.documentElement.dataset.motion;
  }, [value.reduceMotion]);

  useEffect(() => {
    document.documentElement.dataset.hand = value.hand;
  }, [value.hand]);

  useEffect(() => {
    if (value.simpleView) document.documentElement.dataset.simple = "";
    else delete document.documentElement.dataset.simple;
  }, [value.simpleView]);

  return (
    <LookContext value={value}>
      <PreviewContext value={preview}>
        <MotionConfig reducedMotion={still ? "always" : "user"} skipAnimations={still}>
          {children}
        </MotionConfig>
      </PreviewContext>
    </LookContext>
  );
}

export function usePreviewAppearance() {
  return use(PreviewContext);
}

export function useLookParts() {
  return LOOK_PARTS[use(LookContext).look];
}

// Only the switches in tweaks need these; everything that draws uses its parts
export function useLook() {
  return use(LookContext).look;
}

export function useControlSize() {
  return use(LookContext).controlSize;
}

export function useTickSound() {
  return use(LookContext).tickSound;
}

export function useReduceMotion() {
  return use(LookContext).reduceMotion;
}

export function useTextSize() {
  return use(LookContext).textSize;
}

export function useHand() {
  return use(LookContext).hand;
}

export function useSimpleView() {
  return use(LookContext).simpleView;
}

export function useBucketSort() {
  return use(LookContext).bucketSort;
}
