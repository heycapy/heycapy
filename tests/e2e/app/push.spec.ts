import { test, expect, type Page } from "@playwright/test";
import { openNotificationSection, openTweaks } from "../helpers/settings";
import { authState } from "../helpers/auth";

test.use({ storageState: authState("push") });

async function openPushSettings(page: Page) {
  await page.goto("/");
  await openTweaks(page, "reminders");
  return openNotificationSection(page, "push");
}

test("push can be turned on for this device from tweaks", async ({ page }) => {
  const push = await openPushSettings(page);
  await expect(
    push.getByText("this device", { exact: true }).filter({ visible: true })
  ).toBeVisible();
  await expect(push.getByText("off", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(push.getByRole("button", { name: "[ turn on ]" })).toBeEnabled();
  await expect(push.getByText("devices", { exact: true })).toHaveCount(0);
});
