import { useEffect, useRef, useState } from "react";

// True for that long after each `show`
export function useBriefly(ms: number): { shown: boolean; show: () => void } {
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    shown,
    show() {
      clearTimeout(timer.current);
      setShown(true);
      timer.current = setTimeout(() => setShown(false), ms);
    },
  };
}
