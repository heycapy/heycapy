import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import { useColors } from "@/theme/ThemeProvider";
import type { CardColors } from "./alarms";

// An iPhone turns an app dark and light for a moment as it goes to the background, to take its
// pictures. Every alarm would be set again for that, so only what is on the screen counts
export function useCardColors(): CardColors {
  const { card, foreground, mutedForeground } = useColors();
  const colors = useMemo(
    () => ({ background: card, text: foreground, soft: mutedForeground }),
    [card, foreground, mutedForeground]
  );
  const [shown, setShown] = useState(colors);

  useEffect(() => {
    const keep = () => {
      if (AppState.currentState === "active") setShown(colors);
    };
    keep();
    const listener = AppState.addEventListener("change", keep);
    return () => listener.remove();
  }, [colors]);

  return shown;
}
