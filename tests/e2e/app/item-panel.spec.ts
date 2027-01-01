import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  addItem,
  addItemButton,
  createAndSelectBucket,
  inlineEditor,
  itemRow,
  itemTick,
  openItemMenu,
  openSearch,
  openToday,
  uniqueName,
} from "../helpers/buckets";
import { openTweaks } from "../helpers/settings";
import { daysFromNow, enableWebhook, postItem } from "../helpers/webhook";

test.use({ storageState: authState("item-panel"), viewport: { width: 1440, height: 900 } });

const panel = (page: Page) => page.getByRole("dialog", { name: /^edit item/ });
const title = (page: Page) => inlineEditor(page).getByRole("combobox", { name: "title" });
const shownIn = (page: Page, name: string) => page.locator("main").getByText(name, { exact: true });

async function start(page: Page, names: string[]) {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Panel"));
  for (const name of names) await addItem(page, name);
}

test("an item opens beside the list, which stays where it is and stays in use", async ({
  page,
}) => {
  const [first, second] = [uniqueName("first"), uniqueName("second")];
  await start(page, [first, second]);
  const before = await itemRow(page, second).boundingBox();

  await itemRow(page, first).click();
  await expect(panel(page)).toContainText("edit item");
  await expect(title(page)).toBeFocused();
  await expect(itemRow(page, first)).toHaveAttribute("aria-current", "true");
  expect((await itemRow(page, second).boundingBox())?.y).toBe(before?.y);
  await expect(addItemButton(page)).toBeVisible();

  const changed = `${first} changed`;
  await title(page).fill(changed);
  await itemRow(page, second).click();
  await expect(title(page)).toHaveValue(second);
  await expect(title(page)).toBeFocused();
  await expect(shownIn(page, changed)).toBeVisible();
  await expect(itemRow(page, second)).toHaveAttribute("aria-current", "true");

  await itemTick(page, changed).click();
  await expect(itemTick(page, changed)).toBeChecked();
  await expect(title(page)).toHaveValue(second);
  await page.reload();
  await expect(shownIn(page, changed)).toBeVisible();
});

test("x saves, escape and cancel don't, and the row has the focus again", async ({ page }) => {
  const name = uniqueName("keep");
  await start(page, [name]);

  await itemRow(page, name).click();
  await title(page).fill(`${name} no`);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, name)).toBeVisible();
  await expect(itemRow(page, name)).toBeFocused();

  await page.keyboard.press("Enter");
  await title(page).fill(`${name} no`);
  await inlineEditor(page).getByRole("button", { name: "cancel" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, name)).toBeVisible();

  await itemRow(page, name).click();
  await title(page).fill(`${name} yes`);
  await panel(page).getByRole("button", { name: "[ x ]", exact: true }).click();
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, `${name} yes`)).toBeVisible();
  await expect(itemRow(page, `${name} yes`)).toBeFocused();
});

test("tweaks and capy take the panel's place and the item is saved", async ({ page }) => {
  const name = uniqueName("swap");
  await start(page, [name]);
  await itemRow(page, name).click();
  await title(page).fill(`${name} one`);
  const tweaks = await openTweaks(page);
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, `${name} one`)).toBeVisible();

  await itemRow(page, name).click();
  await expect(tweaks).toBeHidden();
  await title(page).fill(`${name} two`);
  await page.getByRole("button", { name: "chat with capy" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, `${name} two`)).toBeVisible();
});

test("the panel shows what its row was just changed to, and goes with a deleted item", async ({
  page,
}) => {
  const name = uniqueName("row");
  await start(page, [name]);
  const column = page.locator("[data-side-column]");
  await itemRow(page, name).click();
  await expect(column).toHaveCount(1);
  await title(page).fill(`${name} typed`);
  const menu = await openItemMenu(page, name);
  await menu.getByRole("button", { name: /^due tomorrow / }).click();
  await expect(inlineEditor(page).getByRole("button", { name: /^time/ })).toBeVisible();
  await expect(title(page)).toHaveValue(`${name} typed`);
  await itemTick(page, name).first().click();
  await expect(inlineEditor(page).getByRole("button", { name: "status: completed" })).toBeVisible();
  await expect(title(page)).toHaveValue(`${name} typed`);

  await (await openItemMenu(page, name)).getByRole("button", { name: "delete" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(column).toHaveCount(0);
});

test("today uses the panel too, search opens an item inside itself", async ({ page }) => {
  await start(page, []);
  const name = uniqueName("due now");
  const webhook = await enableWebhook(page);
  expect(
    (await postItem(page.request, webhook, { title: name, deadline: daysFromNow(-1) })).status()
  ).toBe(201);
  await openToday(page);
  await itemRow(page, name).click();
  await expect(panel(page)).toContainText(/Panel/);
  await title(page).fill(`${name} today`);
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, `${name} today`)).toBeVisible();

  const search = await openSearch(page);
  await search.getByRole("textbox", { name: "search all items" }).fill(name);
  await search.getByRole("button", { name }).first().click();
  await expect(search.getByRole("group", { name: "edit item" })).toBeVisible();
  await expect(panel(page)).toBeHidden();
});

test("making the window smaller saves what was typed, and items then open in the list", async ({
  page,
}) => {
  const name = uniqueName("resize");
  await start(page, [name]);
  await itemRow(page, name).click();
  await title(page).fill(`${name} typed`);
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, `${name} typed`)).toBeVisible();
  await itemRow(page, `${name} typed`).click();
  await expect(page.locator("main").getByRole("group", { name: "edit item" })).toBeVisible();
  await expect(title(page)).toHaveValue(`${name} typed`);
  await expect(page.locator("[data-side-column]")).toHaveCount(0);
});
