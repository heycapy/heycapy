import { sitePage } from "../site";

export const CHANNEL_NOTES = {
  telegram: "get reminders in telegram, tick them there, and add items by sending a message.",
  start: "press start in telegram, then come back here. the rest happens by itself.",
  ntfy: "ntfy is a free app for notifications. install it, then subscribe in it to the topic below. a topic is like a private channel, so pick a name nobody can guess.",
  email:
    "reminders are sent from your own email account. gmail needs an app password: a separate password made only for this.",
  apps: "send reminders to discord, slack, home assistant or your own server. you need its webhook address, a link you copy from that app.",
  secret:
    "running your own server? with this secret it can check that a reminder really came from heycapy.",
} as const;
export const COPIED_MS = 1500;
export const NOT_COPIED = "couldn't copy the secret";
export const TEST_SENT = "sent, check that it arrived";
export const EMAIL_GUIDE_URL = sitePage("guides/email");
export const GMAIL = { server: "smtp.gmail.com", port: 587 } as const;
export const TOPIC_LENGTH = 16;
export const TOPIC_MAX_LENGTH = 100;
export const ADDRESS_MAX_LENGTH = 500;
export const APP_NAME_MAX_LENGTH = 40;
export const CONNECTED_CHECK_MS = 3000;
