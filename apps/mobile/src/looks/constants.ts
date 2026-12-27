// The same ids the web app saves on an account
export const LOOK = { original: "original", modern: "modern" } as const;
export const LOOKS = [LOOK.original, LOOK.modern] as const;
export type Look = (typeof LOOKS)[number];
export const DEFAULT_LOOK: Look = LOOK.modern;
export const LOOK_STORAGE_KEY = "look";
