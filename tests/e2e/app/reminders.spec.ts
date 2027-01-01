import { test, expect } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  openEditForm,
  createAndSelectBucket,
  itemForm,
  uniqueName,
  openDetail,
  detailChip,
  saveEdit,
} from "../helpers/buckets";
import { choose, openSettings, saveSettings } from "../helpers/settings";

test.use({ storageState: authState("reminders") });

test("an item can have several reminders, added from presets or typed, and removed", async ({
  page,
}) => {
  const morning = new Date();
  morning.setHours(8, 0, 0, 0);
  await page.clock.setFixedTime(morning);
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Reminders"));
  const title = uniqueName("flight");

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await dialog.locator("textarea").first().fill(title);
  await expect(detailChip(dialog, "early reminder")).toHaveAccessibleName("early reminder");
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: String(morning.getDate()), exact: true }).click();
  await openDetail(dialog, "early reminder");

  await expect(dialog.getByText("bucket default", { exact: true })).toBeVisible();
  await expect(dialog.getByText("only when due", { exact: true })).toBeVisible();

  await dialog.getByRole("button", { name: "[ + add ]", exact: true }).click();
  await dialog.getByRole("button", { name: "1 hour before", exact: true }).click();
  await expect(dialog.getByText("bucket default", { exact: true })).toHaveCount(0);

  await dialog.getByRole("button", { name: "[ + add ]", exact: true }).click();
  await dialog.getByRole("textbox", { name: "custom reminder amount" }).fill("3");
  await dialog
    .getByRole("group", { name: "custom reminder unit" })
    .getByRole("button", { name: "days", exact: true })
    .click();
  await dialog.getByRole("button", { name: "add custom reminder" }).click();

  const chips = dialog.getByRole("button", { name: /^remove reminder / });
  await expect(chips).toHaveText(["3 days before ×", "1 hour before ×"]);
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).not.toBeVisible();

  await openEditForm(page, title);
  await openDetail(dialog, "early reminder");
  await expect(chips).toHaveText(["3 days before ×", "1 hour before ×"]);
  await expect(detailChip(dialog, "early reminder")).toHaveAccessibleName("early reminder: 2 set");
  await dialog.getByRole("button", { name: "remove reminder 3 days before" }).click();
  await dialog.getByRole("button", { name: "remove reminder 1 hour before" }).click();
  await expect(
    dialog.getByText("only when due", { exact: true }).filter({ visible: true })
  ).toHaveCount(1);

  const none = dialog
    .locator("[data-detail-editor]")
    .getByRole("button", { name: "no reminders", exact: true });
  await none.click();
  await expect(none).toHaveAttribute("aria-pressed", "true");
  await saveEdit(dialog);
  await expect(dialog).not.toBeVisible();

  await openEditForm(page, title);
  await openDetail(dialog, "early reminder");
  await expect(none).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "[ + add ]", exact: true }).click();
  await dialog.getByRole("button", { name: "1 day before", exact: true }).click();
  await expect(none).toHaveAttribute("aria-pressed", "false");
  await expect(chips).toHaveText(["1 day before ×"]);
});

test("a typed reminder over 90 days is refused, and three early ones are the limit", async ({
  page,
}) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Limits"));

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await dialog.locator("textarea").first().fill(uniqueName("renew passport"));
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: "20", exact: true }).click();
  await openDetail(dialog, "early reminder");

  await dialog.getByRole("button", { name: "[ + add ]", exact: true }).click();
  await dialog.getByRole("textbox", { name: "custom reminder amount" }).fill("13");
  await dialog
    .getByRole("group", { name: "custom reminder unit" })
    .getByRole("button", { name: "weeks", exact: true })
    .click();
  await dialog.getByRole("button", { name: "add custom reminder" }).click();
  await expect(dialog.getByText("up to 90 days before")).toBeVisible();
  await dialog.getByRole("button", { name: "[ cancel ]", exact: true }).click();

  for (const preset of ["15 min before", "30 min before", "1 hour before"]) {
    await dialog.getByRole("button", { name: "[ + add ]", exact: true }).click();
    await dialog.getByRole("button", { name: preset, exact: true }).click();
  }
  await expect(dialog.getByRole("button", { name: /^remove reminder / })).toHaveCount(3);
  await expect(dialog.getByRole("button", { name: "[ + add ]", exact: true })).toHaveCount(0);
  await expect(dialog.getByText(/remove one to add another/)).toBeVisible();

  await dialog.getByRole("button", { name: "remove reminder 15 min before" }).click();
  await expect(dialog.getByRole("button", { name: "[ + add ]", exact: true })).toBeVisible();
});

test("new items start with the bucket's default reminders", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Bills"));
  const settings = await openSettings(page, "reminders");
  await choose(settings, "early reminder", "choose…");
  await settings.getByRole("button", { name: "[ + add ]", exact: true }).click();
  await settings.getByRole("button", { name: "2 days before", exact: true }).click();
  await saveSettings(settings);

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await dialog.locator("textarea").first().fill(uniqueName("electricity"));
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: "20", exact: true }).click();
  await openDetail(dialog, "early reminder");
  await expect(dialog.getByText("bucket default", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^remove reminder / })).toHaveText([
    "2 days before ×",
  ]);
});
