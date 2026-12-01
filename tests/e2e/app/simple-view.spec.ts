import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  addItem,
  addItemButton,
  createAndSelectBucket,
  createBucket,
  itemTick,
  uniqueName,
} from "../helpers/buckets";
import { field, option } from "../helpers/settings";
import { enableWebhook, postItem } from "../helpers/webhook";

test.use({ storageState: authState("simple-view") });
test.describe.configure({ mode: "serial" });

const PHONE = { width: 390, height: 844 };

async function setSimpleView(page: Page, on: boolean) {
  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  const tweaks = page.getByRole("dialog", { name: "tweaks" });
  await tweaks.getByRole("button", { name: "accessibility", exact: true }).click();
  await option(field(tweaks, "simple view"), on ? "on" : "off").click();
  if (on) await expect(page.locator("html")).toHaveAttribute("data-simple", "");
  else await expect(page.locator("html")).not.toHaveAttribute("data-simple");
  await page.keyboard.press("Escape");
  await expect(tweaks).not.toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  if (await page.locator("html[data-simple]").count()) await setSimpleView(page, false);
});

// A failed test must not leave the view on for the next one
test.afterEach(async ({ page }) => {
  if (await page.locator("html[data-simple]").count()) await setSimpleView(page, false);
});

async function width(locator: ReturnType<Page["locator"]>) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on screen");
  return box.width;
}

async function bucketWithItems(page: Page, prefix: string, count: number) {
  const name = uniqueName(prefix);
  await createAndSelectBucket(page, name);
  const webhook = await enableWebhook(page);
  const titles = Array.from({ length: count }, (_, i) => uniqueName(`task ${i + 1}`));
  for (const title of titles) {
    expect((await postItem(page.request, webhook, { title })).status()).toBe(201);
  }
  await page.reload();
  await expect(itemTick(page, titles[0])).toBeVisible();
  return { name, titles };
}

function checkboxes(page: Page) {
  return page.getByRole("checkbox");
}

function addDialog(page: Page) {
  return page.getByRole("dialog", { name: /^add to / });
}

test("simple view drops the clutter, shows big controls, switches lists, and stays after a reload", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const first = uniqueName("Groceries");
  const second = uniqueName("Chores");
  await createBucket(page, second);
  await createAndSelectBucket(page, first);
  const title = uniqueName("milk");
  await addItem(page, title);
  const normalTick = await width(itemTick(page, title));
  const normalAdd = await width(addItemButton(page));
  await expect(page.getByRole("button", { name: "chat with capy" })).toBeVisible();

  await setSimpleView(page, true);
  await expect(page.locator('nav[aria-label="buckets"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "chat with capy" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^getting started/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "your menu", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: `${first}, change list` })).toBeVisible();
  await expect(page.getByText("1 to do", { exact: true })).toBeVisible();
  expect(await width(itemTick(page, title))).toBeGreaterThan(normalTick);
  expect(await width(addItemButton(page))).toBeGreaterThan(normalAdd);
  expect(await width(addItemButton(page))).toBeGreaterThan(PHONE.width * 0.8);

  await page.getByRole("button", { name: `${first}, change list` }).click();
  await page.getByRole("button", { name: second, exact: true }).click();
  await expect(page.getByRole("button", { name: `${second}, change list` })).toBeVisible();
  await expect(page.getByText("0 to do", { exact: true })).toBeVisible();
  await expect(page.getByText("nothing to do", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-simple", "");
  await expect(page.getByRole("button", { name: `${second}, change list` })).toBeVisible();

  await setSimpleView(page, false);
  await expect(page.locator('nav[aria-label="buckets"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "chat with capy" })).toBeVisible();
});

test("the list shows three tasks and the rest wait behind more", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  await bucketWithItems(page, "Many", 5);
  await setSimpleView(page, true);

  await expect(checkboxes(page)).toHaveCount(3);
  await expect(page.getByText("5 to do", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "2 more", exact: true }).click();
  await expect(checkboxes(page)).toHaveCount(5);
  await page.getByRole("button", { name: "show less", exact: true }).click();
  await expect(checkboxes(page)).toHaveCount(3);
  await setSimpleView(page, false);
});

test("ticking a task takes it off the list", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const { titles } = await bucketWithItems(page, "Tick", 2);
  await setSimpleView(page, true);
  await expect(page.getByText("2 to do", { exact: true })).toBeVisible();

  await itemTick(page, titles[0]).click();
  await expect(itemTick(page, titles[0])).toHaveCount(0);
  await expect(page.getByText("1 to do", { exact: true })).toBeVisible();
  await expect(itemTick(page, titles[1])).toBeVisible();
  await setSimpleView(page, false);
});

test("one tap opens a clean box, enter adds the task and the new task shows first", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const { name } = await bucketWithItems(page, "Quick", 4);
  await setSimpleView(page, true);
  await expect(checkboxes(page)).toHaveCount(3);

  await addItemButton(page).click();
  const dialog = addDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(`add to ${name}`)).toBeVisible();
  const box = dialog.getByRole("textbox", { name: "new item" });
  await expect(box).toBeFocused();
  await expect(dialog.getByRole("button", { name: "add", exact: true })).toBeDisabled();

  const title = uniqueName("buy oat milk");
  await box.fill(title);
  await box.press("Enter");
  await expect(dialog).toHaveCount(0);
  await expect(itemTick(page, title)).toBeVisible();
  await expect(checkboxes(page).first()).toHaveAccessibleName(title);
  await expect(page.getByText("5 to do", { exact: true })).toBeVisible();
  await expect(addItemButton(page)).toBeVisible();
  await setSimpleView(page, false);
});

test("the add button in the box adds too, and escape leaves without adding", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  await bucketWithItems(page, "Escape", 1);
  await setSimpleView(page, true);
  await expect(page.getByText("1 to do", { exact: true })).toBeVisible();

  await addItemButton(page).click();
  const dialog = addDialog(page);
  const dropped = uniqueName("never added");
  await dialog.getByRole("textbox", { name: "new item" }).fill(dropped);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(itemTick(page, dropped)).toHaveCount(0);
  await expect(page.getByText("1 to do", { exact: true })).toBeVisible();

  await addItemButton(page).click();
  const title = uniqueName("call mum");
  await dialog.getByRole("textbox", { name: "new item" }).fill(title);
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(itemTick(page, title)).toBeVisible();
  await expect(page.getByText("2 to do", { exact: true })).toBeVisible();
  await setSimpleView(page, false);
});

test("a day or time typed in words shows as a date before adding, and can be kept as plain words", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  await bucketWithItems(page, "Dates", 1);
  await setSimpleView(page, true);

  await addItemButton(page).click();
  const dialog = addDialog(page);
  const box = dialog.getByRole("textbox", { name: "new item" });
  await expect(dialog.getByText("or type it in words, like tomorrow 5pm")).toBeVisible();

  const stamp = Date.now();
  await box.fill(`call mum ${stamp} tomorrow 5pm`);
  await expect(dialog.getByText(/^due tomorrow · 5:00 pm$/)).toBeVisible();
  await box.press("Enter");
  await expect(dialog).toHaveCount(0);
  const dated = page.getByRole("button", { name: new RegExp(`^call mum ${stamp}`) });
  await expect(dated).toContainText("tomorrow");
  await expect(dated).toContainText("5:00 pm");
  await expect(dated).not.toContainText("5pm");

  await addItemButton(page).click();
  await box.fill(`meet ${stamp} tomorrow`);
  await dialog.getByRole("button", { name: "don't set a date", exact: true }).click();
  await expect(dialog.getByText("or type it in words, like tomorrow 5pm")).toBeVisible();
  await box.press("Enter");
  await expect(dialog).toHaveCount(0);
  const plain = page.getByRole("button", { name: `meet ${stamp} tomorrow` });
  await expect(plain).toBeVisible();
  await expect(plain).not.toContainText("tomorrow ·");
  await setSimpleView(page, false);
});

function whenGroup(page: Page) {
  return addDialog(page).getByRole("group", { name: "when" });
}

function whenChips(page: Page) {
  return whenGroup(page).getByRole("button");
}

test("the date chips follow the time of day", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.clock.setFixedTime(new Date(2031, 2, 7, 9, 0));
  await page.goto("/");
  await bucketWithItems(page, "Chips", 1);
  await setSimpleView(page, true);

  await addItemButton(page).click();
  await expect(whenChips(page)).toHaveText(["this afternoon", "tonight", "tomorrow", "pick a day"]);
  await page.keyboard.press("Escape");

  await page.clock.setFixedTime(new Date(2031, 2, 7, 15, 0));
  await addItemButton(page).click();
  await expect(whenChips(page)).toHaveText(["tonight", "tomorrow", "pick a day"]);
  await page.keyboard.press("Escape");

  await page.clock.setFixedTime(new Date(2031, 2, 7, 22, 0));
  await addItemButton(page).click();
  await expect(whenChips(page)).toHaveText([
    "tomorrow morning",
    "tomorrow afternoon",
    "pick a day",
  ]);
  await page.keyboard.press("Escape");
  await setSimpleView(page, false);
});

test("a chip sets the date, says so in words, can be undone, and is announced once added", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.clock.setFixedTime(new Date(2031, 2, 7, 9, 0));
  await page.goto("/");
  await bucketWithItems(page, "Chip pick", 1);
  await setSimpleView(page, true);

  await addItemButton(page).click();
  const dialog = addDialog(page);
  const box = dialog.getByRole("textbox", { name: "new item" });
  const title = uniqueName("call the plumber");
  await box.fill(title);
  const tonight = whenGroup(page).getByRole("button", { name: "tonight", exact: true });
  await expect(tonight).toHaveAttribute("aria-pressed", "false");
  await tonight.click();
  await expect(tonight).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByText("due today · 8:00 pm")).toBeVisible();

  await tonight.click();
  await expect(tonight).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.getByText("or type it in words, like tomorrow 5pm")).toBeVisible();

  await whenGroup(page).getByRole("button", { name: "tomorrow", exact: true }).click();
  await expect(dialog.getByText("due tomorrow · 9:00 am")).toBeVisible();
  await dialog.getByRole("button", { name: "don't set a date", exact: true }).click();
  await expect(dialog.getByText("or type it in words, like tomorrow 5pm")).toBeVisible();

  await whenGroup(page).getByRole("button", { name: "tomorrow", exact: true }).click();
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(`added ${title}, due tomorrow · 9:00 am`)).toBeVisible();
  const row = page.getByRole("button", { name: new RegExp(`^${title}`) });
  await expect(row).toContainText("tomorrow");
  await expect(row).toContainText("9:00 am");
  await setSimpleView(page, false);
});

test("pick a day opens the date and time pickers, starting from tomorrow at 9", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.clock.setFixedTime(new Date(2031, 2, 7, 9, 0));
  await page.goto("/");
  await bucketWithItems(page, "Pick day", 1);
  await setSimpleView(page, true);

  await addItemButton(page).click();
  const dialog = addDialog(page);
  const title = uniqueName("renew passport");
  await dialog.getByRole("textbox", { name: "new item" }).fill(title);
  await whenGroup(page).getByRole("button", { name: "pick a day", exact: true }).click();
  await expect(dialog.getByText("due tomorrow · 9:00 am")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "date: Mar 8", exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "time: 9 am", exact: true })).toBeVisible();

  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: new RegExp(`^${title}`) })).toContainText(
    "9:00 am"
  );
  await setSimpleView(page, false);
});
