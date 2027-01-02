import { test, expect, type Locator, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  choose,
  closeDialog,
  expectSelected,
  expectValue,
  goBack,
  menuChoice,
  nameInput,
  openPage,
  openSettings,
  option,
  saveSettings,
  settingRow,
  switchRow,
} from "../helpers/settings";
import {
  activeBucketTitle,
  addItem,
  createAndSelectBucket,
  createBucket,
  itemRow,
  itemTick,
  selectBucket,
  uniqueName,
  expectListed,
} from "../helpers/buckets";

test.use({ storageState: authState("settings") });
test.describe.configure({ mode: "default" });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("bucket settings panel", () => {
  let bucketName: string;

  test.beforeEach(async ({ page }) => {
    bucketName = uniqueName("Modal Test");
    await createAndSelectBucket(page, bucketName);
  });

  test("opens on the list of pages with the bucket name in the header", async ({ page }) => {
    const dialog = await openSettings(page);
    await expect(dialog.getByText(`bucket settings ${bucketName}`)).toBeVisible();
    await expect(nameInput(dialog)).toHaveValue(bucketName);
    for (const name of ["items", "fields", "reminders", "people", "advanced"])
      await expect(dialog.locator(`[data-page="${name}"]`)).toBeVisible();
  });

  test("X button closes the panel", async ({ page }) => {
    const dialog = await openSettings(page);
    await closeDialog(dialog);
  });

  test("docked beside the list it stays open on an outside click", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const dialog = await openSettings(page);
    await expect(dialog).toHaveCSS("opacity", "1");
    await page.mouse.click(10, 10);
    await expect(dialog).toBeVisible();
  });

  test("as a sheet over the list an outside click closes it", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    const dialog = await openSettings(page);
    // an outside click only counts once the sheet has finished opening, as for a person
    await expect(dialog).toHaveCSS("transform", "none");
    await page.mouse.click(10, 10);
    await expect(dialog).not.toBeVisible();
  });

  test("closing with a change asks first, and discarding drops it", async ({ page }) => {
    let dialog = await openSettings(page);
    await nameInput(dialog).fill("unsaved name");
    await openPage(dialog, "items");
    await choose(dialog, "sort by", "my own order");
    await option(switchRow(dialog, "read only"), "on").click();

    await option(dialog, "[ x ]").click();
    const warning = page.getByRole("alertdialog", { name: "unsaved changes" });
    await option(warning, "[ keep editing ]").click();
    await expect(warning).toBeHidden();
    await expectValue(dialog, "sort by", "my own order");

    await option(dialog, "[ x ]").click();
    await option(warning, "[ discard ]").click();
    await expect(dialog).not.toBeVisible();

    await expect(activeBucketTitle(page)).toHaveText(bucketName);
    dialog = await openSettings(page);
    await expect(nameInput(dialog)).toHaveValue(bucketName);
    await openPage(dialog, "items");
    await expectValue(dialog, "sort by", "date added");
    await expectSelected(option(switchRow(dialog, "read only"), "off"));
    await expect(switchRow(dialog, "drag to reorder")).not.toBeVisible();
  });

  test("a page opens from the list and back returns to it", async ({ page }) => {
    const dialog = await openSettings(page, "items");
    await expect(settingRow(dialog, "sort by")).toBeVisible();
    await expect(nameInput(dialog)).toHaveCount(0);

    await goBack(dialog);
    await expect(nameInput(dialog)).toBeVisible();
    await expect(dialog.locator('[data-page="items"]')).toBeFocused();
  });

  test("the save bar shows only once something changed, and stays across pages", async ({
    page,
  }) => {
    const dialog = await openSettings(page);
    const save = option(dialog, "[ save ]");
    await expect(save).toHaveCount(0);

    await openPage(dialog, "items");
    await option(switchRow(dialog, "read only"), "on").click();
    await expect(save).toBeVisible();

    await goBack(dialog);
    await expect(save).toBeVisible();
    await option(dialog, "[ discard ]").click();
    await expect(save).toHaveCount(0);
  });

  test("reopening starts at the list of pages", async ({ page }) => {
    let dialog = await openSettings(page, "advanced");
    await closeDialog(dialog);

    dialog = await openSettings(page);
    await expect(nameInput(dialog)).toBeVisible();
  });
});

test.describe("rename bucket", () => {
  let bucketName: string;

  test.beforeEach(async ({ page }) => {
    bucketName = uniqueName("Rename Test");
    await createAndSelectBucket(page, bucketName);
  });

  test("renames the bucket in the tab list and header", async ({ page }) => {
    const newName = uniqueName("Renamed");
    const dialog = await openSettings(page);
    await nameInput(dialog).fill(newName);
    await saveSettings(dialog);

    await expectListed(page, newName);
    await expectListed(page, bucketName, false);
    await expect(activeBucketTitle(page)).toHaveText(newName);
  });

  test("rename survives a reload", async ({ page }) => {
    const newName = uniqueName("Renamed");
    const dialog = await openSettings(page);
    await nameInput(dialog).fill(newName);
    await saveSettings(dialog);

    await page.reload();
    await expectListed(page, newName);
    await expectListed(page, bucketName, false);
  });

  test("trims surrounding whitespace from the new name", async ({ page }) => {
    const newName = uniqueName("Trimmed");
    const dialog = await openSettings(page);
    await nameInput(dialog).fill(`   ${newName}   `);
    await saveSettings(dialog);
    await expect(activeBucketTitle(page)).toHaveText(newName);
  });

  test("save is disabled for an empty or whitespace-only name", async ({ page }) => {
    const dialog = await openSettings(page);
    const save = option(dialog, "[ save ]");

    await nameInput(dialog).fill("");
    await expect(save).toBeDisabled();

    await nameInput(dialog).fill("   ");
    await expect(save).toBeDisabled();

    await nameInput(dialog).fill("x");
    await expect(save).toBeEnabled();
  });

  test("shows a live character counter", async ({ page }) => {
    const dialog = await openSettings(page);
    await nameInput(dialog).fill("abcde");
    await expect(dialog.getByText("5/100", { exact: true })).toBeVisible();

    await nameInput(dialog).fill("");
    await expect(dialog.getByText(/^\d+\/100$/)).not.toBeVisible();
  });

  test("rejects renaming to a name that already exists", async ({ page }) => {
    const otherName = uniqueName("Other Bucket");
    await createBucket(page, otherName);
    await selectBucket(page, bucketName);

    const dialog = await openSettings(page);
    await nameInput(dialog).fill(otherName);
    await dialog.getByRole("button", { name: "[ save ]", exact: true }).click();

    await expect(dialog.getByText("A bucket with this name already exists.")).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test("rejects renaming to an existing name in a different case", async ({ page }) => {
    const otherName = uniqueName("Other Bucket");
    await createBucket(page, otherName);
    await selectBucket(page, bucketName);

    const dialog = await openSettings(page);
    await nameInput(dialog).fill(otherName.toLowerCase());
    await dialog.getByRole("button", { name: "[ save ]", exact: true }).click();
    await expect(dialog.getByText("A bucket with this name already exists.")).toBeVisible();
  });

  test("changing only the letter case of its own name is allowed", async ({ page }) => {
    const dialog = await openSettings(page);
    await nameInput(dialog).fill(bucketName.toUpperCase());
    await saveSettings(dialog);
    await expect(activeBucketTitle(page)).toHaveText(bucketName.toUpperCase());
  });
});

test.describe("items settings", () => {
  test.beforeEach(async ({ page }) => {
    await createAndSelectBucket(page, uniqueName("Items Settings"));
  });

  const openItems = (page: Page) => openSettings(page, "items");

  test("defaults: sort by date added, show done items on, read only off", async ({ page }) => {
    const dialog = await openItems(page);
    await expectValue(dialog, "sort by", "date added");
    await expectSelected(option(switchRow(dialog, "show done items"), "on"));
    await expectSelected(option(switchRow(dialog, "read only"), "off"));
    await expectValue(dialog, "new items are due", "no date");
  });

  test("sort by is single-select, and escape closes only its menu", async ({ page }) => {
    const dialog = await openItems(page);
    await choose(dialog, "sort by", "due date");
    await expectValue(dialog, "sort by", "due date");

    await settingRow(dialog, "sort by").click();
    await expect(menuChoice(dialog, "sort by", "due date")).toHaveAttribute("aria-checked", "true");
    await expect(menuChoice(dialog, "sort by", "date added")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    await page.keyboard.press("Escape");
    await expect(dialog.getByRole("menu")).toHaveCount(0);
    await expect(settingRow(dialog, "sort by")).toBeFocused();
  });

  test("drag to reorder only appears for my own order", async ({ page }) => {
    const dialog = await openItems(page);
    await expect(switchRow(dialog, "drag to reorder")).not.toBeVisible();

    await choose(dialog, "sort by", "my own order");
    await expect(switchRow(dialog, "drag to reorder")).toBeVisible();

    await choose(dialog, "sort by", "due date");
    await expect(switchRow(dialog, "drag to reorder")).not.toBeVisible();
  });

  test("my own order with drag enabled persists", async ({ page }) => {
    let dialog = await openItems(page);
    await choose(dialog, "sort by", "my own order");
    await option(switchRow(dialog, "drag to reorder"), "on").click();
    await saveSettings(dialog);

    await page.reload();
    dialog = await openItems(page);
    await expectValue(dialog, "sort by", "my own order");
    await expectSelected(option(switchRow(dialog, "drag to reorder"), "on"));
  });

  test("repeating items default to waiting, and each mode explains itself", async ({ page }) => {
    const dialog = await openItems(page);
    await expectValue(dialog, "repeating items", "wait until done");
    await expect(dialog.getByText(/a repeating item stays until you tick it/)).toBeVisible();

    await choose(dialog, "repeating items", "skip if missed");
    await expectValue(dialog, "repeating items", "skip if missed");
    await expect(dialog.getByText(/it's marked missed/)).toBeVisible();
  });

  test("repeating items mode persists", async ({ page }) => {
    let dialog = await openItems(page);
    await choose(dialog, "repeating items", "count from done");
    await saveSettings(dialog);

    await page.reload();
    dialog = await openItems(page);
    await expectValue(dialog, "repeating items", "count from done");
  });

  test("show done items off hides completed items from the list", async ({ page }) => {
    const active = uniqueName("still to do");
    const done = uniqueName("already done");
    await addItem(page, active);
    await addItem(page, done);
    await itemTick(page, done).click();
    await expect(itemTick(page, done)).toBeChecked();

    let dialog = await openItems(page);
    await option(switchRow(dialog, "show done items"), "off").click();
    await saveSettings(dialog);

    await expect(itemRow(page, done)).not.toBeVisible();
    await expect(itemRow(page, active)).toBeVisible();

    dialog = await openItems(page);
    await expectSelected(option(switchRow(dialog, "show done items"), "off"));
    await option(switchRow(dialog, "show done items"), "on").click();
    await saveSettings(dialog);

    await expect(itemRow(page, done)).toBeVisible();
    await expect(itemRow(page, active)).toBeVisible();
  });

  test("read only hides the add box and blocks editing", async ({ page }) => {
    const title = uniqueName("locked item");
    await addItem(page, title);

    let dialog = await openItems(page);
    await option(switchRow(dialog, "read only"), "on").click();
    await saveSettings(dialog);

    await expect(page.getByRole("button", { name: "add item", exact: true })).toBeHidden();
    await itemRow(page, title).click();
    await expect(page.getByText("edit item", { exact: true })).not.toBeVisible();

    dialog = await openItems(page);
    await expectSelected(option(switchRow(dialog, "read only"), "on"));
    await option(switchRow(dialog, "read only"), "off").click();
    await saveSettings(dialog);

    await expect(page.getByRole("button", { name: "add item", exact: true })).toBeVisible();
  });

  test("a due date of your own previews valid input and flags invalid input", async ({ page }) => {
    const dialog = await openItems(page);
    await choose(dialog, "new items are due", "another…");
    const input = dialog.getByPlaceholder("e.g. 7 days, 2 weeks");

    await input.fill("nonsense");
    await expect(dialog.getByText("unrecognized format", { exact: true })).toBeVisible();

    await input.fill("3 days");
    await expect(dialog.getByText("unrecognized format", { exact: true })).not.toBeVisible();
    await expect(dialog.getByText(/→/)).toBeVisible();
  });

  test("when new items are due persists and is normalised", async ({ page }) => {
    let dialog = await openItems(page);
    await choose(dialog, "new items are due", "another…");
    await dialog.getByPlaceholder("e.g. 7 days, 2 weeks").fill("14 days");
    await saveSettings(dialog);

    dialog = await openItems(page);
    await expectValue(dialog, "new items are due", "in 2 weeks");

    await choose(dialog, "new items are due", "another…");
    await dialog.getByPlaceholder("e.g. 7 days, 2 weeks").fill("10 days");
    await saveSettings(dialog);

    dialog = await openItems(page);
    await expect(dialog.getByPlaceholder("e.g. 7 days, 2 weeks")).toHaveValue("10 days");
    await choose(dialog, "new items are due", "no date");
    await saveSettings(dialog);

    dialog = await openItems(page);
    await expectValue(dialog, "new items are due", "no date");
  });
});

test.describe("reminder settings", () => {
  let dialog: Locator;

  test.beforeEach(async ({ page }) => {
    await createAndSelectBucket(page, uniqueName("Notifs Test"));
    dialog = await openSettings(page, "reminders");
  });

  async function toChannels(panel: Locator) {
    await goBack(panel);
    await openPage(panel, "advanced", "where reminders go");
  }

  async function toArrivals(panel: Locator) {
    await goBack(panel);
    await openPage(panel, "advanced", "add items from other apps");
  }

  const channel = (panel: Locator, name: string, state: "on" | "off") =>
    option(switchRow(panel, name), state);

  test("defaults: the user's working channel, repeat once, triggers off", async () => {
    await expectValue(dialog, "repeat until it's done", /\bno$/);
    await expectValue(dialog, "tell me when it's overdue", /\bno$/);

    await toArrivals(dialog);
    await expectSelected(channel(dialog, "tell me when one arrives", "off"));
    await goBack(dialog);
    await openPage(dialog, "where reminders go");
    await expectSelected(channel(dialog, "email", "on"));
    await expectSelected(channel(dialog, "ntfy", "off"));
    await expectSelected(channel(dialog, "telegram", "off"));
  });

  test("more than one channel can be on, and each turns off on its own", async () => {
    await toChannels(dialog);
    await channel(dialog, "ntfy", "on").click();
    await expectSelected(channel(dialog, "ntfy", "on"));
    await expectSelected(channel(dialog, "email", "on"));
    await expectSelected(channel(dialog, "telegram", "off"));

    await channel(dialog, "email", "off").click();
    await expectSelected(channel(dialog, "email", "off"));
    await expectSelected(channel(dialog, "ntfy", "on"));
  });

  test("repeat until done is single-select", async () => {
    await choose(dialog, "repeat until it's done", "every day");
    await expectValue(dialog, "repeat until it's done", "every day");

    await choose(dialog, "repeat until it's done", "no");
    await expectValue(dialog, "repeat until it's done", "no");
  });

  test("early reminders start empty and can be added and removed", async () => {
    await choose(dialog, "early reminder", "choose…");
    const chips = dialog.getByRole("button", { name: /^remove reminder / });
    await expect(chips).toHaveCount(0);

    await dialog.getByRole("button", { name: "[ + add ]", exact: true }).click();
    await dialog.getByRole("button", { name: "1 day before", exact: true }).click();
    await expect(chips).toHaveText(["1 day before ×"]);
    await expectValue(dialog, "early reminder", "1 set");

    await dialog.getByRole("button", { name: "remove reminder 1 day before" }).click();
    await expect(chips).toHaveCount(0);
    await expectValue(dialog, "early reminder", "only when due");
  });

  test("all-day time accepts 12h and 24h formats and rejects invalid times", async () => {
    await choose(dialog, "all-day items ring at", "another time…");
    const input = dialog.getByPlaceholder("e.g. 9 am, 2:30 pm, 14:00");

    await input.fill("14:30");
    await input.blur();
    await expect(input).toHaveValue("2:30 pm");

    await input.fill("9 am");
    await input.blur();
    await expect(input).toHaveValue("9 am");

    await input.fill("25:00");
    await input.blur();
    await expect(dialog.getByText("unrecognized format", { exact: true })).toBeVisible();
  });

  test("overdue choices show only while it is on", async () => {
    await expect(settingRow(dialog, "then every")).not.toBeVisible();

    await choose(dialog, "tell me when it's overdue", "yes");
    await settingRow(dialog, "then every").click();
    for (const freq of ["15 min", "30 min", "1 hour", "2 hours", "4 hours", "8 hours"])
      await expect(menuChoice(dialog, "then every", freq)).toBeVisible();
    await menuChoice(dialog, "then every", "4 hours").click();
    await expectValue(dialog, "then every", "4 hours");

    await choose(dialog, "then every", "just once");
    await expectValue(dialog, "then every", "just once");

    await choose(dialog, "tell me when it's overdue", "no");
    await expect(settingRow(dialog, "then every")).not.toBeVisible();
  });

  test("all reminder settings persist after save and reload", async ({ page }) => {
    await choose(dialog, "early reminder", "choose…");
    await dialog.getByRole("button", { name: "[ + add ]", exact: true }).click();
    await dialog.getByRole("textbox", { name: "custom reminder amount" }).fill("3");
    await dialog.getByRole("button", { name: "add custom reminder" }).click();
    await choose(dialog, "all-day items ring at", "another time…");
    const notifyAt = dialog.getByPlaceholder("e.g. 9 am, 2:30 pm, 14:00");
    await notifyAt.fill("8:15 am");
    await notifyAt.blur();
    await choose(dialog, "repeat until it's done", "every day");
    await choose(dialog, "tell me when it's overdue", "yes");
    await choose(dialog, "then every", "2 hours");
    await toArrivals(dialog);
    await channel(dialog, "tell me when one arrives", "on").click();
    await goBack(dialog);
    await openPage(dialog, "where reminders go");
    await channel(dialog, "telegram", "on").click();
    await saveSettings(dialog);

    await page.reload();
    const reopened = await openSettings(page, "reminders");
    await expectValue(reopened, "early reminder", "1 set");
    await expectValue(reopened, "all-day items ring at", "8:15am");
    await expectValue(reopened, "repeat until it's done", "every day");
    await expectValue(reopened, "tell me when it's overdue", "yes");
    await expectValue(reopened, "then every", "2 hours");
    await toArrivals(reopened);
    await expectSelected(channel(reopened, "tell me when one arrives", "on"));
    await goBack(reopened);
    await openPage(reopened, "where reminders go");
    await expectSelected(channel(reopened, "email", "on"));
    await expectSelected(channel(reopened, "telegram", "on"));
    await expectSelected(channel(reopened, "ntfy", "off"));
  });

  test("first overdue alert defaults to 1 hour and the choice persists", async ({ page }) => {
    await choose(dialog, "tell me when it's overdue", "yes");
    await expectValue(dialog, "first alert after", "1 hour");
    await choose(dialog, "first alert after", "30 min");
    await saveSettings(dialog);

    const reopened = await openSettings(page, "reminders");
    await expectValue(reopened, "first alert after", "30 min");
  });

  test("turning overdue off clears the saved repeat frequency", async ({ page }) => {
    await choose(dialog, "tell me when it's overdue", "yes");
    await choose(dialog, "then every", "2 hours");
    await saveSettings(dialog);

    let reopened = await openSettings(page, "reminders");
    await choose(reopened, "tell me when it's overdue", "no");
    await saveSettings(reopened);

    reopened = await openSettings(page, "reminders");
    await choose(reopened, "tell me when it's overdue", "yes");
    await expectValue(reopened, "then every", "just once");
  });
});

test.describe("advanced settings and removing", () => {
  let bucketName: string;
  let dialog: Locator;

  test.beforeEach(async ({ page }) => {
    bucketName = uniqueName("Advanced Test");
    await createAndSelectBucket(page, bucketName);
    dialog = await openSettings(page);
  });

  test("advanced pages open in the panel and go back to advanced", async () => {
    await openPage(dialog, "advanced");
    for (const name of ["where reminders go", "telegram buttons", "add items from other apps"]) {
      await openPage(dialog, name);
      await goBack(dialog);
      await expect(dialog).toHaveAccessibleName(/^advanced /);
    }
    await goBack(dialog);
    await expect(nameInput(dialog)).toBeVisible();
  });

  test("archive removes the bucket from the tab list", async ({ page }) => {
    await option(dialog, "archive").click();
    await expect(dialog).not.toBeVisible();
    await expectListed(page, bucketName, false);

    await page.reload();
    await expectListed(page, bucketName, false);
  });

  test("delete asks for confirmation, confirm removes the bucket", async ({ page }) => {
    await option(dialog, "delete").click();
    await expect(dialog.getByText(/^delete this bucket\?/)).toBeVisible();
    await expect(option(dialog, "delete")).not.toBeVisible();

    await option(dialog, "[ confirm ]").click();
    await expect(dialog).not.toBeVisible();
    await expectListed(page, bucketName, false);

    await page.reload();
    await expectListed(page, bucketName, false);
  });

  test("delete cancel restores the delete row and keeps the bucket", async ({ page }) => {
    await option(dialog, "delete").click();
    await option(dialog, "[ cancel ]").click();

    await expect(dialog.getByText(/^delete this bucket\?/)).not.toBeVisible();
    await expect(option(dialog, "[ confirm ]")).not.toBeVisible();
    await expect(option(dialog, "delete")).toBeVisible();

    await closeDialog(dialog);
    await expectListed(page, bucketName);
  });

  test("delete confirmation is reset when settings are reopened", async ({ page }) => {
    await option(dialog, "delete").click();
    await expect(dialog.getByText(/^delete this bucket\?/)).toBeVisible();
    await closeDialog(dialog);

    const reopened = await openSettings(page);
    await expect(option(reopened, "delete")).toBeVisible();
    await expect(reopened.getByText(/^delete this bucket\?/)).not.toBeVisible();
  });
});
