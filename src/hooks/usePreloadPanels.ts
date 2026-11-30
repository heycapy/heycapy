import { useEffect } from "react";
import { PANEL_LOADERS } from "@/components/layout/panels";

// The panels load on first open, so offline the first open would need a file that was never fetched.
// Fetch them once the first view is up and the browser is idle, so the service worker keeps them
export function usePreloadPanels(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const start = () => {
      // A failed preload costs nothing: opening the panel loads it again and shows that error
      for (const load of PANEL_LOADERS) load().catch(() => undefined);
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start);
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 2000);
    return () => clearTimeout(id);
  }, [ready]);
}
