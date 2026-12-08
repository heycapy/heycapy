import { test, expect } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  openEditForm,
  addItem,
  createAndSelectBucket,
  editForm,
  itemMenu,
  itemRow,
  itemRowContainer,
  itemTick,
  openItemMenu,
  selectBucket,
  uniqueName,
  openDetail,
  saveEdit,
} from "../helpers/buckets";
import { field, openSettings, option, saveSettings } from "../helpers/settings";

test.use({
  storageState: authState("item-menu"),
  permissions: ["clipboard-read", "clipboard-write"],
});
test.describe.configure({ mode: "default" });

function daysFromToday(days: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

function shortDate(d: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${two(d.getFullYear() % 100)}`;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Item menu"));
});

test("quick dates move an item, and a picked date too, back returns from the calendar", async ({
  page,
}) => {
  const title = uniqueName("call mom");
  await addItem(page, title);

  let menu = await openItemMenu(page, title);
  await expect(menu.getByRole("button", { name: /^due today / })).toBeVisible();
  await expect(menu.getByRole("button", { name: /^due next week / })).toBeVisible();
  await menu.getByRole("button", { name: /^due tomorrow / }).click();
  await expect(menu).not.toBeVisible();
  await expect(itemRow(page, title)).toContainText(`${shortDate(daysFromToday(1))} 9:00 am`);

  await itemRow(page, title).click({ button: "right" });
  menu = itemMenu(page, title);
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("button", { name: /^due tomorrow / })).toHaveCount(0);

  await menu.getByRole("button", { name: "pick a date…" }).click();
  await menu.getByRole("button", { name: "[ back ]", exact: true }).click();
  await expect(menu.getByRole("button", { name: /^due today / })).toBeVisible();

  await menu.getByRole("button", { name: "pick a date…" }).click();
  await menu.getByRole("button", { name: "next month" }).click();
  await menu.getByRole("button", { name: "5", exact: true }).click();
  await expect(menu).not.toBeVisible();
  const tomorrow = daysFromToday(1);
  const fifth = new Date(tomorrow.getFullYear(), tomorrow.getMonth() + 1, 5);
  await expect(itemRow(page, title)).toContainText(`${shortDate(fifth)} 9:00 am`);
});

test("escape, a click outside and [x] close the menu", async ({ page }) => {
  const title = uniqueName("close me");
  await addItem(page, title);

  await openItemMenu(page, title);
  await page.keyboard.press("Escape");
  await expect(itemMenu(page, title)).not.toBeVisible();

  await openItemMenu(page, title);
  await page.mouse.click(5, 5);
  await expect(itemMenu(page, title)).not.toBeVisible();

  const menu = await openItemMenu(page, title);
  await menu.getByRole("button", { name: "close menu" }).click();
  await expect(menu).not.toBeVisible();
});

test("copy title, and delete with undo", async ({ page }) => {
  const title = uniqueName("renew passport");
  await addItem(page, title);

  let menu = await openItemMenu(page, title);
  await menu.getByRole("button", { name: "copy title" }).click();
  await expect(page.getByText("copied", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(title);

  menu = await openItemMenu(page, title);
  await menu.getByRole("button", { name: "delete" }).click();
  await expect(itemRow(page, title)).toHaveCount(0);
  await page.getByRole("button", { name: /undo/ }).click();
  await expect(itemRow(page, title)).toBeVisible();
});

test("a repeating item moves only this time: the next one stays on schedule", async ({ page }) => {
  const title = uniqueName("gym");
  await addItem(page, title);
  await (await openItemMenu(page, title)).getByRole("button", { name: /^due next week / }).click();

  await openEditForm(page, title);
  const dialog = editForm(page);
  await openDetail(dialog, "repeat");
  await dialog.getByRole("button", { name: "custom", exact: true }).click();
  await dialog.getByRole("button", { name: "on", exact: true }).click();
  await dialog.getByRole("button", { name: "week", exact: true }).click();
  await saveEdit(dialog);
  await expect(dialog).not.toBeVisible();

  const menu = await openItemMenu(page, title);
  await expect(menu.getByText("↺ weekly · moves only this time")).toBeVisible();
  await menu.getByRole("button", { name: /^due tomorrow / }).click();
  await expect(itemRow(page, title)).toContainText(`${shortDate(daysFromToday(1))} 9:00 am`);

  await itemTick(page, title).click();
  await expect(
    page.getByRole("button", {
      name: new RegExp(`${title}.*${shortDate(daysFromToday(14))} 9:00 am`),
    })
  ).toBeVisible();
});

test("works in today, and moving out of today takes the item off the list", async ({ page }) => {
  const title = uniqueName("pay bill");
  await addItem(page, title);
  await (await openItemMenu(page, title)).getByRole("button", { name: /^due today / }).click();

  await page.getByRole("button", { name: "today", exact: true }).click();
  const today = page.getByRole("region", { name: "today" });
  await expect(today.getByRole("button", { name: title })).toBeVisible();
  await today.getByRole("button", { name: title }).click({ button: "right" });
  await itemMenu(page, title)
    .getByRole("button", { name: /^due tomorrow / })
    .click();
  await expect(today.getByRole("button", { name: title })).toHaveCount(0);
});

test("done from the menu, then reopen", async ({ page }) => {
  const title = uniqueName("book dentist");
  await addItem(page, title);
  const tick = itemTick(page, title);
  await expect(tick).not.toBeChecked();

  let menu = await openItemMenu(page, title);
  await menu.getByRole("button", { name: "done", exact: true }).click();
  await expect(menu).not.toBeVisible();
  await expect(tick).toBeChecked();

  menu = await openItemMenu(page, title);
  await expect(menu.getByRole("button", { name: "done", exact: true })).toHaveCount(0);
  await menu.getByRole("button", { name: "reopen", exact: true }).click();
  await expect(tick).not.toBeChecked();
});

test("done from the menu in today takes the item off the list and completes it", async ({
  page,
}) => {
  const bucket = uniqueName("Errands");
  await createAndSelectBucket(page, bucket);
  const title = uniqueName("post the letter");
  await addItem(page, title);
  await (await openItemMenu(page, title)).getByRole("button", { name: /^due today / }).click();

  await page.getByRole("button", { name: "today", exact: true }).click();
  const today = page.getByRole("region", { name: "today" });
  await today.getByRole("button", { name: title }).click({ button: "right" });
  await itemMenu(page, title).getByRole("button", { name: "done", exact: true }).click();
  await expect(today.getByRole("button", { name: title })).toHaveCount(0);

  await selectBucket(page, bucket);
  await expect(itemTick(page, title)).toBeChecked();
});

test("the menu of a search result opens on top of search and works", async ({ page }) => {
  const title = uniqueName("find the charger");
  await addItem(page, title);

  await page.getByRole("button", { name: "search", exact: true }).click();
  const search = page.getByRole("dialog", { name: "search" });
  await search.getByRole("textbox", { name: "search all items" }).fill(title);
  const row = search.getByRole("button", { name: title });
  await row.hover();
  await row.locator("xpath=..").getByRole("button", { name: "item menu", exact: true }).click();
  await itemMenu(page, title).getByRole("button", { name: "copy title", exact: true }).click();
  await expect(itemMenu(page, title)).toBeHidden();
  await expect(search).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(title);

  await row.hover();
  await row.locator("xpath=..").getByRole("button", { name: "item menu", exact: true }).click();
  await expect(itemMenu(page, title)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(itemMenu(page, title)).toBeHidden();
  await expect(search).toBeVisible();
});

test("read-only buckets only offer copy title", async ({ page }) => {
  const title = uniqueName("read me");
  await addItem(page, title);
  const settings = await openSettings(page);
  await option(field(settings, "read only"), "on").click();
  await saveSettings(settings);

  const menu = await openItemMenu(page, title);
  await expect(menu.getByRole("button")).toHaveText(["[x]", "copy title"]);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true });

  test("long-press opens a menu that fits the screen, without opening the item", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "touch is driven through Chrome DevTools");
    const title = uniqueName("water plants");
    await addItem(page, title);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      itemRowContainer(page, title).getByRole("button", { name: "item menu" })
    ).toBeVisible();

    const box = await itemRow(page, title).boundingBox();
    if (!box) throw new Error("row has no box");
    const point = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
    await page.waitForTimeout(700);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

    const menu = itemMenu(page, title);
    await expect(menu).toBeVisible();
    await expect(editForm(page)).toHaveCount(0);
    const menuBox = await menu.boundingBox();
    expect(menuBox?.x).toBeGreaterThanOrEqual(8);
    expect((menuBox?.x ?? 0) + (menuBox?.width ?? 0)).toBeLessThanOrEqual(390 - 8);

    await menu.getByRole("button", { name: /^due tomorrow / }).tap();
    await expect(menu).not.toBeVisible();
    await expect(itemRow(page, title)).toContainText(`${shortDate(daysFromToday(1))} 9:00 am`);
  });
});
