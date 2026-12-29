import { sitePage } from "../site";

export const CHANNEL_NOTES = {
  telegram: "get reminders in telegram, tick them there, and add items by sending a message.",
  start: "press start there and come back. it connects by itself.",
  ntfy: "a free app that shows whatever is sent to its topic. subscribe to the same topic there.",
  email: "reminder emails go out through your own mail account. gmail needs an app password.",
  apps: "discord, slack, home assistant or your own server, by its webhook address.",
  secret: "its signing secret is in the web app.",
} as const;
export const TEST_SENT = "sent, check that it arrived";
export const EMAIL_GUIDE_URL = sitePage("guides/email");
export const GMAIL = { server: "smtp.gmail.com", port: 587 } as const;
export const TOPIC_LENGTH = 16;
export const TOPIC_MAX_LENGTH = 100;
export const ADDRESS_MAX_LENGTH = 500;
export const APP_NAME_MAX_LENGTH = 40;
export const CONNECTED_CHECK_MS = 3000;
