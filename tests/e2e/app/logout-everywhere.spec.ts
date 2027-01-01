import { test, expect } from "@playwright/test";
import { authState } from "../helpers/auth";
import { openTweaks } from "../helpers/settings";

test.use({ storageState: authState("logout-everywhere") });

test("sign out everywhere ends the session in every browser", async ({ page, browser }) => {
  const otherDevice = await browser.newContext({ storageState: authState("logout-everywhere") });
  const other = await otherDevice.newPage();
  await other.goto("/");
  await expect(other.getByRole("button", { name: "tweaks", exact: true })).toBeVisible();

  await page.goto("/");
  await openTweaks(page, "account");
  await page.getByRole("button", { name: "[ sign out everywhere ]" }).click();
  await expect(
    page.getByText("ends your sessions on every device, including this one.")
  ).toBeVisible();
  await page
    .getByRole("dialog", { name: "sign out everywhere?" })
    .getByRole("button", { name: "[ sign out everywhere ]" })
    .click();
  await expect(page).toHaveURL(/\/login$/);

  await other.goto("/");
  await expect(other).toHaveURL(/\/login$/);
  await otherDevice.close();
});
