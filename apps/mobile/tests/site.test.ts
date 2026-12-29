import { expect, it } from "vitest";
import { EMAIL_GUIDE_URL } from "@/settings/reminder-channels/constants";
import { LEGAL_PAGES, sitePage } from "@/settings/site";

it("opens every page of the site without its links to buying", () => {
  expect(LEGAL_PAGES.map(sitePage)).toEqual([
    "https://heycapy.xyz/privacy?app",
    "https://heycapy.xyz/terms?app",
  ]);
  expect(EMAIL_GUIDE_URL).toBe("https://heycapy.xyz/guides/email?app");
});
