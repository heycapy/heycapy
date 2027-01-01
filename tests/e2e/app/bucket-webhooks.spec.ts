import { test, expect, type Page } from "@playwright/test";
import Database from "better-sqlite3";
import { authState, specUserEmail } from "../helpers/auth";
import { E2E_DATABASE_FILE } from "../helpers/env";
import { createAndSelectBucket, selectBucket, uniqueName } from "../helpers/buckets";
import {
  closeDialog,
  expectSelected,
  openSettings,
  option,
  saveSettings,
  openNotificationSection,
  openTweaks,
  switchRow,
} from "../helpers/settings";

test.use({ storageState: authState("bucket-webhooks") });

// The test adds a webhook and keeps it, so a repeat or a retry has to start without one
test.beforeEach(() => {
  const db = new Database(E2E_DATABASE_FILE);
  db.prepare(
    "delete from outgoing_webhooks where user_id = (select id from users where email = ?)"
  ).run(specUserEmail("bucket-webhooks"));
  db.close();
});

async function addWebhookInTweaks(page: Page, name: string, url: string) {
  await openTweaks(page, "reminders");
  const box = await openNotificationSection(page, "other apps");
  await box.getByRole("button", { name: "[ add app + ]" }).click();
  await box.getByPlaceholder("work slack").fill(name);
  await box.getByPlaceholder("https://example.com/hooks/heycapy").fill(url);
  await box.getByRole("button", { name: "[ save ]" }).click();
  await expect(box.getByRole("button", { name: "[ send test ]" })).toBeVisible();
}

test("webhooks on by default reach buckets that follow tweaks, and each bucket can pick its own", async ({
  page,
}) => {
  const older = uniqueName("Work");
  await page.goto("/");
  await createAndSelectBucket(page, older);

  const openChannels = () => openSettings(page, "advanced", "where reminders go");
  let settings = await openChannels();
  await expect(settings).toContainText("discord, slack or your own server: tweaks");
  await closeDialog(settings);

  await addWebhookInTweaks(page, "team chat", "https://discord.com/api/webhooks/1/abc");
  await page.goto("/");
  await selectBucket(page, older);

  settings = await openChannels();
  await expectSelected(option(switchRow(settings, "team chat"), "on"));
  await option(switchRow(settings, "team chat"), "off").click();
  await expect(settings.getByRole("button", { name: "use tweaks" })).toBeVisible();
  await saveSettings(settings);

  settings = await openChannels();
  await expectSelected(option(switchRow(settings, "team chat"), "off"));
  await closeDialog(settings);

  await createAndSelectBucket(page, uniqueName("Fresh"));
  settings = await openChannels();
  await expectSelected(option(switchRow(settings, "team chat"), "on"));
  await closeDialog(settings);
});
