import { ACCOUNT_PAGES, CHANNEL_PAGES, CHANNELS_PAGE, type Page } from "./constants";

export const isAccountPage = (page: Page) => ACCOUNT_PAGES.some((each) => each === page);
export const isChannelPage = (page: Page) =>
  page === "app" || CHANNEL_PAGES.some((each) => each === page);

// Where back leads, undefined for the list of pages
export function pageBefore(page: Page): Page | undefined {
  if (isAccountPage(page)) return "account";
  if (page === "app") return "other apps";
  if (page === CHANNELS_PAGE) return "reminders";
  return isChannelPage(page) ? CHANNELS_PAGE : undefined;
}
