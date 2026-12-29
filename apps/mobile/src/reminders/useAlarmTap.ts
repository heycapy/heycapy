import { useEffect } from "react";
import { addEventListener, getLinkingURL } from "expo-linking";
import { useRouter } from "expo-router";
import { readAlarmLink } from "./alarm-link";

// The phone goes on giving the link the app was opened with, also after signing out and in
let startRead = false;

// Opens the item of a tapped alarm card, also when the tap is what opened the app
export function useAlarmTap(onTap: () => void) {
  const router = useRouter();

  useEffect(() => {
    const open = (url: string | null) => {
      const target = url && readAlarmLink(url);
      if (!target) return;
      onTap();
      // Closes a drawer on the way: drawers keep or save what is in them
      router.dismissTo({ pathname: "/", params: { bucket: target.bucket } });
      router.push({ pathname: "/edit", params: target });
    };
    if (!startRead) open(getLinkingURL());
    startRead = true;
    const listener = addEventListener("url", ({ url }) => open(url));
    return () => listener.remove();
  }, [router, onTap]);
}
