import { useEffect } from "react";
import { useSync } from "@/sync/SyncProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { clearLists, hasWidgets, showLists } from "./widget";
import { useWidgetTicks } from "./use-widget-ticks";
import { widgetLists } from "./widget-lists";

// Keeps the home screen widget and the app the same
export function WidgetLists() {
  const { snapshot, userId } = useSync();
  const { themeOf } = useTheme();
  const dark = themeOf("dark");
  const light = themeOf("light");
  useWidgetTicks();

  useEffect(() => {
    if (!hasWidgets || !snapshot?.downloaded) return;
    // One that fails is made up for by the next change
    showLists(JSON.stringify(widgetLists(snapshot, userId, { dark, light }))).catch(
      () => undefined
    );
  }, [snapshot, userId, dark, light]);

  // Signed out: the next person on this phone must not see them
  useEffect(() => () => void clearLists().catch(() => undefined), []);
  return null;
}
