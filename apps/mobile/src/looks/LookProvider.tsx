import { createContext, use, useState, type PropsWithChildren } from "react";
import { DEFAULT_LOOK, type Look } from "./constants";
import { savedLook, saveLook } from "./look-store";
import { LOOK_PARTS, type LookParts } from "./parts";

type LookContext = { look: Look; setLook: (look: Look) => void };

const Context = createContext<LookContext>({ look: DEFAULT_LOOK, setLook: () => {} });

export const useLook = (): LookContext => use(Context);
export const useLookParts = (): LookParts => LOOK_PARTS[useLook().look];

export function LookProvider({ children }: PropsWithChildren) {
  const [look, setLook] = useState(savedLook);

  function pick(next: Look) {
    setLook(next);
    saveLook(next);
  }

  return <Context value={{ look, setLook: pick }}>{children}</Context>;
}

// Everything inside keeps this look, whatever the person picked
export function PinnedLook({ look, children }: PropsWithChildren<{ look: Look }>) {
  return <Context value={{ look, setLook: () => {} }}>{children}</Context>;
}
