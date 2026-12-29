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
import { FOLLOW_UP, REMINDER_CHANNEL } from "./constants";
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
    (await getAllScheduledNotificationsAsync())
      .filter(({ identifier }) => !identifier.startsWith(FOLLOW_UP))
      .map(({ identifier, content }) => ({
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

// Those about an item that is done, moved or gone since its alarm was stopped
export async function endFollowUps(stillOpen: Set<string>): Promise<void> {
  for (const { identifier } of await getAllScheduledNotificationsAsync()) {
    if (!identifier.startsWith(FOLLOW_UP)) continue;
    if (stillOpen.has(identifier.slice(FOLLOW_UP.length))) continue;
    await cancelScheduledNotificationAsync(identifier);
  }
}
