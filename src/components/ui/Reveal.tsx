import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "framer-motion";
import { REVEAL_SECONDS } from "./constants";

// Content that grows into place and folds away, instead of the page jumping
export function Reveal({ show, children }: { show: boolean; children: ReactNode }) {
  const duration = useReducedMotionConfig() ? 0 : REVEAL_SECONDS;
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
          animate={{ height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } }}
          exit={{ height: 0, opacity: 0, overflow: "hidden" }}
          transition={{ duration, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
