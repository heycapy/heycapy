const DISTANCE = 64;
// Seconds a quick swipe is taken to go on for after the finger lifts
const TOSS = 0.1;

type Swipe = { translationX: number; translationY: number; velocityX: number; velocityY: number };
export type Away = "left" | "right" | "down";

// Which way a swipe sends the message off, undefined when it comes back. Never up
export function swipedAway(swipe: Swipe): Away | undefined {
  "worklet";
  const x = swipe.translationX + swipe.velocityX * TOSS;
  const y = swipe.translationY + swipe.velocityY * TOSS;
  if (y > Math.abs(x)) return y >= DISTANCE ? "down" : undefined;
  if (Math.abs(x) < DISTANCE) return undefined;
  return x > 0 ? "right" : "left";
}
