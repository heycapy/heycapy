import { useEffect } from "react";
import { useRouter } from "expo-router";
import { clearLastNotificationResponse, useLastNotificationResponse } from "expo-notifications";

// Opens the bucket of a tapped reminder, also when the tap is what opened the app
export function useReminderTap() {
  const router = useRouter();
  const response = useLastNotificationResponse();

  useEffect(() => {
    const bucketId = response?.notification.request.content.data?.bucketId;
    if (typeof bucketId !== "number") return;
    clearLastNotificationResponse();
    router.navigate({ pathname: "/", params: { bucket: String(bucketId) } });
  }, [response, router]);
}
