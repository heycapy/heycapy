import { OUT_OF_CREDITS_ANDROID, OUT_OF_CREDITS_IOS } from "./constants";

export function creditsText(left: number, system: string): string {
  if (left > 0) return `${left} capy ${left === 1 ? "credit" : "credits"} left`;
  return system === "android" ? OUT_OF_CREDITS_ANDROID : OUT_OF_CREDITS_IOS;
}
