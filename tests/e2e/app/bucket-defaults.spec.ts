import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import { createAndSelectBucket, uniqueName, selectBucket } from "../helpers/buckets";
import {
  choose,
  expectFromTweaks,
  expectValue,
  field,
  goBack,
  openPage,
  openSettings,
  openTweaks,
  option,
  saveSettings,
} from "../helpers/settings";

test.use({ storageState: authState("bucket-defaults") });
// the tests share one user and its defaults in tweaks
test.describe.configure({ mode: "serial" });

async function openDefaults(page: Page) {
  await page.goto("/");
  await openTweaks(page, "reminders");
  const box = page.getByRole("group", { name: "bucket defaults" });
  await expect(box).toBeVisible();
  return box;
}

const REPEAT = "repeat until it's done";

async function saveTweaks(page: Page) {
  await page.getByRole("button", { name: "[ save ]", exact: true }).click();
  await expect(page.getByText("unsaved changes", { exact: true })).toBeHidden();
}

test("a new bucket starts on the defaults from tweaks and shows they come from there", async ({
  page,
}) => {
  const defaults = await openDefaults(page);
  await defaults.getByRole("button", { name: "[ + add ]", exact: true }).click();
  await option(defaults, "1 day before").click();
  await option(field(defaults, "repeat until it's done"), "every day").click();
  await saveTweaks(page);

  await createAndSelectBucket(page, uniqueName("Defaults"));
  const settings = await openSettings(page, "reminders");

  await expectValue(settings, "early reminder", "1 set");
  await expectValue(settings, REPEAT, "every day");
  for (const label of [REPEAT, "all-day items ring at", "tell me when it's overdue"])
    await expectFromTweaks(settings, label);
  await goBack(settings);
  await openPage(settings, "advanced", "where reminders go");
  await expect(settings.getByText("from tweaks", { exact: true })).toBeVisible();
});

test("changing a setting in the bucket makes it the bucket's own, and it can go back", async ({
  page,
}) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Own"));
  let settings = await openSettings(page, "reminders");
  await choose(settings, REPEAT, "no");
  await expectValue(settings, REPEAT, "no");
  await expectFromTweaks(settings, "all-day items ring at");
  await expectFromTweaks(settings, REPEAT, false);
  await saveSettings(settings);

  settings = await openSettings(page, "reminders");
  await expectValue(settings, REPEAT, "no");
  await choose(settings, REPEAT, "as set in tweaks");
  await expectValue(settings, REPEAT, "every day");
  await expectFromTweaks(settings, REPEAT);
  await saveSettings(settings);

  settings = await openSettings(page, "reminders");
  await expectValue(settings, REPEAT, "every day");
  await expectFromTweaks(settings, REPEAT);
});

test("changing tweaks changes the buckets that follow it", async ({ page }) => {
  await page.goto("/");
  const name = uniqueName("Follows");
  await createAndSelectBucket(page, name);

  const defaults = await openDefaults(page);
  await option(field(defaults, "repeat until it's done"), "no").click();
  await saveTweaks(page);

  await page.goto("/");
  await selectBucket(page, name);
  const settings = await openSettings(page, "reminders");
  await expectValue(settings, REPEAT, "no");
  await expectFromTweaks(settings, REPEAT);
});
