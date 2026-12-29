// iOS keeps the 64 soonest and drops the rest
export const MAX_SCHEDULED = 64;
// Apple doesn't say how many alarms it takes; one that isn't set comes as a notification
export const MAX_ALARMS = 32;
// An alarm that starts while its item is looked up counts as rung, or it would be cut off
export const JUST_RUNG_MS = 60_000;
// How StopIntent.swift names a notification about an item whose alarm was stopped
export const FOLLOW_UP = "stopped:";
export const ALARM_IDS = "4fb7b9c1-ca90-47c1-80d3-d065ee51cdb2";
export type AlarmPermission = "unsupported" | "unasked" | "denied" | "allowed";
export const REMINDERS_STORAGE_KEY = "reminders";
export const REMINDER_CHANNEL = { id: "reminders", name: "Reminders" } as const;
export const REMINDER_CHOICES = ["on", "off"] as const;
export type ReminderChoice = (typeof REMINDER_CHOICES)[number];

export const REMINDER_OFFER = "get reminders on this phone, also without a connection?";
export const REMINDERS_BLOCKED =
  "notifications are off for this app in the phone's settings, so no reminders can show";
export const ALARMS_UNASKED = "to ring for urgent items, this phone needs your permission";
export const ALARMS_BLOCKED =
  "alarms are off for this app in the phone's settings, so urgent items can't ring";
export const ALARMS_UNSUPPORTED = "this phone can't ring a real alarm for urgent items";
export const NOTIFIES_INSTEAD = "you get a notification instead";
export const REMINDERS_FAILED = "this phone couldn't set up your reminders, it will try again";
