import { ACCOUNT_PAGES, type Page } from "./constants";

export const isAccountPage = (page: Page) => ACCOUNT_PAGES.some((each) => each === page);

// Where back leads, undefined for the list of pages
export const pageBefore = (page: Page): Page | undefined =>
  isAccountPage(page) ? "account" : undefined;
