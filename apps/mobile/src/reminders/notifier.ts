import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationPermissionsStatus,
} from "expo-notifications";
import { REMINDER_CHANNEL } from "./constants";
import { createScheduler, sameText } from "./scheduler";

// Without this a reminder that comes while the app is open isn't shown
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const isAllowed = ({ granted, ios }: NotificationPermissionsStatus) =>
  granted || ios?.status === IosAuthorizationStatus.PROVISIONAL;

export const notificationsAllowed = async () => isAllowed(await getPermissionsAsync());

export async function askForNotifications(): Promise<boolean> {
  // Android only asks once a channel exists, and an iPhone has none
  await setNotificationChannelAsync(REMINDER_CHANNEL.id, {
    name: REMINDER_CHANNEL.name,
    importance: AndroidImportance.HIGH,
  });
  return isAllowed(await requestPermissionsAsync());
}

// One for the whole app: signing out and in again must not have two at work
export const phoneReminders = createScheduler({
  scheduled: async () =>
    (await getAllScheduledNotificationsAsync()).map(({ identifier, content }) => ({
      id: identifier,
      title: content.title,
      body: content.body,
    })),
  isCurrent: sameText,
  schedule: async ({ id, bucketId, at, title, body }) => {
    await scheduleNotificationAsync({
      identifier: id,
      content: { title, body, sound: true, data: { bucketId } },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: REMINDER_CHANNEL.id,
      },
    });
  },
  cancel: cancelScheduledNotificationAsync,
});
