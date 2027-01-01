import { test, expect, type Locator } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  expectValue,
  menuChoice,
  openSettings,
  saveSettings,
  settingRow,
} from "../helpers/settings";
import {
  activeBucketTitle,
  addItem,
  createAndSelectBucket,
  itemRow,
  uniqueName,
} from "../helpers/buckets";

test.use({ storageState: authState("reminder-buttons") });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

const BUTTONS = "remind me again in";

async function expectButtons(dialog: Locator, picked: Record<string, boolean>) {
  await settingRow(dialog, BUTTONS).click();
  for (const [name, on] of Object.entries(picked))
    await expect(menuChoice(dialog, BUTTONS, name)).toHaveAttribute("aria-checked", String(on));
  await dialog.page().keyboard.press("Escape");
}

test("reminder buttons default to 1 hour + tomorrow and are saved per bucket", async ({ page }) => {
  await createAndSelectBucket(page, uniqueName("Buttons"));
  const dialog = await openSettings(page, "reminders");
  await expectButtons(dialog, { "15 min": false, "30 min": false, "1 hour": true, tomorrow: true });

  await settingRow(dialog, BUTTONS).click();
  await menuChoice(dialog, BUTTONS, "15 min").click();
  await menuChoice(dialog, BUTTONS, "tomorrow").click();
  await page.keyboard.press("Escape");
  await expectValue(dialog, BUTTONS, "1 hour, 15 min");
  await saveSettings(dialog);

  const reopened = await openSettings(page, "reminders");
  await expectButtons(reopened, { "15 min": true, "1 hour": true, tomorrow: false });
});

test("a notification link opens its item's bucket", async ({ page }) => {
  const target = uniqueName("Bills");
  const title = uniqueName("pay rent");
  await createAndSelectBucket(page, target);
  await addItem(page, title);
  const itemId = (
    await itemRow(page, title)
      .locator("xpath=ancestor::*[starts-with(@id,'item-')][1]")
      .getAttribute("id")
  )?.replace("item-", "");
  const bucketId = await page.evaluate(
    () =>
      (
        JSON.parse(sessionStorage.getItem("heycapy-ui") ?? "{}") as {
          state?: { activeBucketId?: number };
        }
      ).state?.activeBucketId
  );

  await createAndSelectBucket(page, uniqueName("Other"));
  await page.goto(`/?bucket=${bucketId}#item-${itemId}`);

  await expect(activeBucketTitle(page)).toHaveText(target);
  await expect(itemRow(page, title)).toBeInViewport();
  const row = page.locator(`#item-${itemId}`);
  await expect(row).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page).toHaveURL(/\/$/);
  await expect(row).toHaveCSS("background-color", "rgba(0, 0, 0, 0)", { timeout: 8000 });
});
