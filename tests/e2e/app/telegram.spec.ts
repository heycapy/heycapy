import { test, expect, type Locator, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import { createAndSelectBucket, createBucket, selectBucket, uniqueName } from "../helpers/buckets";
import {
  choose,
  expectSelected,
  expectValue,
  menuChoice,
  openSettings,
  option,
  saveSettings,
  settingRow,
  switchRow,
} from "../helpers/settings";

test.use({ storageState: authState("telegram") });
test.describe.configure({ mode: "default" });

async function openTelegram(page: Page): Promise<Locator> {
  return openSettings(page, "advanced", "telegram buttons");
}

async function expectPicked(dialog: Locator, menu: string, picked: Record<string, boolean>) {
  await settingRow(dialog, menu).click();
  for (const [name, on] of Object.entries(picked))
    await expect(menuChoice(dialog, menu, name)).toHaveAttribute("aria-checked", String(on));
  await dialog.page().keyboard.press("Escape");
}

async function toggle(dialog: Locator, menu: string, ...names: string[]) {
  await settingRow(dialog, menu).click();
  for (const name of names) await menuChoice(dialog, menu, name).click();
  await dialog.page().keyboard.press("Escape");
}

const DEADLINES = "deadline buttons";
const TIMES = "time buttons";
const ASK = "ask if it repeats";

function aliasInput(dialog: Locator): Locator {
  return dialog.getByPlaceholder("e.g. todo, sub, work");
}

function uniqueAlias(prefix: string): string {
  return `${prefix}${Date.now()}`.slice(0, 32);
}

let bucketName: string;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  bucketName = uniqueName("Telegram Test");
  await createAndSelectBucket(page, bucketName);
});

test("defaults: common deadline buttons, five time slots, no repeats step", async ({ page }) => {
  const dialog = await openTelegram(page);
  await expect(aliasInput(dialog)).toHaveValue("");

  await expectPicked(dialog, DEADLINES, {
    today: true,
    tomorrow: true,
    "this week": true,
    "no deadline": true,
    "end of month": false,
    "pick date": false,
  });
  await expectPicked(dialog, TIMES, {
    "9am": true,
    "12pm": true,
    "3pm": true,
    "6pm": true,
    "9pm": true,
  });
  await expectValue(dialog, TIMES, "5 picked");
  await expectSelected(option(switchRow(dialog, ASK), "off"));
});

test("alias is sanitised to telegram command characters and previewed", async ({ page }) => {
  const dialog = await openTelegram(page);
  await aliasInput(dialog).fill("My-Alias 2!");
  await expect(aliasInput(dialog)).toHaveValue("myalias2");
  await expect(
    dialog.getByText("type /myalias2 title in telegram to skip the bucket picker")
  ).toBeVisible();
});

test("alias and options persist after save", async ({ page }) => {
  const alias = uniqueAlias("keep");
  let dialog = await openTelegram(page);
  await aliasInput(dialog).fill(alias);
  await toggle(dialog, DEADLINES, "end of month");
  await option(switchRow(dialog, ASK), "on").click();
  await choose(dialog, "starts on", "monthly");
  await saveSettings(dialog);

  dialog = await openTelegram(page);
  await expect(aliasInput(dialog)).toHaveValue(alias);
  await expectPicked(dialog, DEADLINES, { "end of month": true });
  await expectSelected(option(switchRow(dialog, ASK), "on"));
  await expectValue(dialog, "starts on", "monthly");
});

test("rejects an alias that shadows a built-in bot command", async ({ page }) => {
  const dialog = await openTelegram(page);
  await aliasInput(dialog).fill("add");
  await option(dialog, "[ save ]").click();
  await expect(
    dialog.getByText("/add is a built-in bot command — pick another alias")
  ).toBeVisible();
  await expect(aliasInput(dialog)).toHaveValue("add");
});

test("rejects an alias already used by another bucket", async ({ page }) => {
  const alias = uniqueAlias("dup");
  let dialog = await openTelegram(page);
  await aliasInput(dialog).fill(alias);
  await saveSettings(dialog);

  const other = uniqueName("Other Telegram");
  await createBucket(page, other);
  await selectBucket(page, other);
  dialog = await openTelegram(page);
  await aliasInput(dialog).fill(alias);
  await option(dialog, "[ save ]").click();
  await expect(dialog.getByText(`/${alias} is already used by "${bucketName}"`)).toBeVisible();
});

test("alias is capped at telegram's 32 character command limit", async ({ page }) => {
  const dialog = await openTelegram(page);
  await aliasInput(dialog).fill("a".repeat(40));
  await expect(aliasInput(dialog)).toHaveValue("a".repeat(32));
});

test("the last remaining deadline button cannot be turned off", async ({ page }) => {
  const dialog = await openTelegram(page);
  await toggle(dialog, DEADLINES, "today", "tomorrow", "this week", "no deadline");
  await expectValue(dialog, DEADLINES, "no deadline");
  await expectPicked(dialog, DEADLINES, { "no deadline": true });
});

test("custom time slots can be added, validated and removed", async ({ page }) => {
  const dialog = await openTelegram(page);
  const input = dialog.getByPlaceholder("e.g. 5:30pm or 17:30");
  const add = option(dialog, "add time");

  await input.fill("5:30pm");
  await add.click();
  await expectValue(dialog, TIMES, "6 picked");
  await expectPicked(dialog, TIMES, { "5:30pm": true });

  await input.fill("25:99");
  await add.click();
  await expect(dialog.getByText("invalid — try 5:30pm or 17:30")).toBeVisible();

  await input.fill("9am");
  await add.click();
  await expect(dialog.getByText("already added")).toBeVisible();

  await toggle(dialog, TIMES, "5:30pm");
  await expectValue(dialog, TIMES, "5 picked");
});

test("reset to defaults restores the default config", async ({ page }) => {
  const dialog = await openTelegram(page);
  await aliasInput(dialog).fill("temp");
  await toggle(dialog, DEADLINES, "pick date");
  await option(dialog, "[ reset to defaults ]").click();

  await expect(aliasInput(dialog)).toHaveValue("");
  await expectPicked(dialog, DEADLINES, { "pick date": false });
});
