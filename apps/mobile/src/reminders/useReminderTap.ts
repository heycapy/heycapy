import { useEffect } from "react";
import { usePathname, useRouter } from "expo-router";
import { clearLastNotificationResponse, useLastNotificationResponse } from "expo-notifications";

// Opens the bucket of a tapped reminder, also when the tap is what opened the app
export function useReminderTap() {
  const router = useRouter();
  const pathname = usePathname();
  const response = useLastNotificationResponse();

  useEffect(() => {
    const bucketId = response?.notification.request.content.data?.bucketId;
    if (typeof bucketId !== "number") return;
    clearLastNotificationResponse();
    const home = { pathname: "/", params: { bucket: String(bucketId) } } as const;
    if (pathname === "/lists") router.dismissTo(home);
    else router.navigate(home);
  }, [response, router, pathname]);
}
