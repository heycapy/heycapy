import { useEffect } from "react";
import { addEventListener, getLinkingURL } from "expo-linking";
import { useRouter } from "expo-router";
import { readAlarmLink } from "@/reminders/alarm-link";
import { readWidgetLink } from "@/widget/widget-link";

// The phone goes on giving the link the app was opened with, also after signing out and in
let startRead = false;

// Opens what a tapped alarm card or widget points at, also when the tap is what opened the app
export function useLinkTap(onTap: () => void) {
  const router = useRouter();

  useEffect(() => {
    const open = (url: string | null) => {
      if (!url) return;
      const alarm = readAlarmLink(url);
      const widget = readWidgetLink(url);
      const target = alarm ?? widget;
      if (!target) return;
      onTap();
      // Closes a drawer on the way: drawers keep or save what is in them
      router.dismissTo({ pathname: "/", params: { bucket: target.bucket } });
      if (alarm) router.push({ pathname: "/edit", params: alarm });
      else if (widget?.add) router.push({ pathname: "/add", params: widget.add });
    };
    if (!startRead) open(getLinkingURL());
    startRead = true;
    const listener = addEventListener("url", ({ url }) => open(url));
    return () => listener.remove();
  }, [router, onTap]);
}
