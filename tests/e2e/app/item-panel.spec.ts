import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  addItem,
  addItemButton,
  newItemForm,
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

const panel = (page: Page) => page.getByRole("dialog", { name: "edit item", exact: true });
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

test("x saves, escape doesn't, and the row has the focus again", async ({ page }) => {
  const name = uniqueName("keep");
  await start(page, [name]);

  await itemRow(page, name).click();
  await title(page).fill(`${name} no`);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, name)).toBeVisible();
  await expect(itemRow(page, name)).toBeFocused();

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
  await itemTick(page, name).click();
  await expect(itemTick(page, name)).toBeChecked();
  await expect(title(page)).toHaveValue(`${name} typed`);

  await (await openItemMenu(page, name)).getByRole("button", { name: "delete" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(column).toHaveCount(0);
});

test("repeat opens under its row, saves with the rest, and delete can be undone", async ({
  page,
}) => {
  await start(page, []);
  const name = uniqueName("bills");
  const webhook = await enableWebhook(page);
  await postItem(page.request, webhook, { title: name, deadline: daysFromNow(2) });
  await itemRow(page, name).click();
  const repeat = inlineEditor(page).getByRole("button", { name: /^repeat/ });
  await expect(repeat).toContainText("never");
  await repeat.click();
  await inlineEditor(page).getByRole("button", { name: "every day", exact: true }).click();
  await expect(repeat).toContainText("every day");
  await title(page).click();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeHidden();
  await expect(itemRow(page, name)).toContainText(/daily|every day/);

  await itemRow(page, name).click();
  await title(page).fill(`${name} gone`);
  await inlineEditor(page).getByRole("button", { name: "delete", exact: true }).click();
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, name)).toBeHidden();
  await page.getByRole("button", { name: "undo" }).click();
  await expect(shownIn(page, name)).toBeVisible();
});

test("repeat and reminders appear once there is a date", async ({ page }) => {
  const name = uniqueName("someday");
  await start(page, [name]);
  await itemRow(page, name).click();
  const repeat = inlineEditor(page).getByRole("button", { name: /^repeat/ });
  const reminder = inlineEditor(page).getByRole("button", { name: /^early reminder/ });
  await expect(repeat).toHaveCount(0);
  await expect(reminder).toHaveCount(0);
  await inlineEditor(page).getByRole("button", { name: "tomorrow", exact: true }).click();
  await expect(repeat).toContainText("never");
  await expect(reminder).toBeVisible();
});

const newTitle = (page: Page) => newItemForm(page).getByRole("combobox", { name: "title" });

test("the panel stays for the next item, and keeps what was typed when closed", async ({
  page,
}) => {
  await start(page, []);
  const [first, second] = [uniqueName("first"), uniqueName("second")];
  await addItemButton(page).click();
  const form = newItemForm(page);
  await newTitle(page).fill(first);
  await page.keyboard.press("Enter");
  await expect(itemRow(page, first)).toBeVisible();
  await expect(newTitle(page)).toHaveValue("");
  await expect(newTitle(page)).toBeFocused();

  await newTitle(page).fill(second);
  await expect(newTitle(page)).toHaveValue(second);
  await page
    .getByRole("dialog", { name: "new item" })
    .getByRole("button", { name: "[ x ]" })
    .click();
  await expect(form).toBeHidden();
  await expect(itemRow(page, second)).toHaveCount(0);
  await addItemButton(page).click();
  await expect(newTitle(page)).toHaveValue(second);
});

test("opening a row takes the panel over from a new item, and back again", async ({ page }) => {
  const name = uniqueName("existing");
  await start(page, [name]);
  await addItemButton(page).click();
  await newTitle(page).fill("half typed");

  await itemRow(page, name).click();
  await expect(inlineEditor(page)).toBeVisible();
  await expect(newItemForm(page)).toHaveCount(0);
  await expect(title(page)).toHaveValue(name);

  await addItemButton(page).click();
  await expect(newItemForm(page)).toBeVisible();
  await expect(inlineEditor(page)).toHaveCount(0);
  await expect(newTitle(page)).toHaveValue("half typed");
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

  await itemRow(page, `${name} today`).click();
  await panel(page)
    .getByRole("button", { name: /^Panel/ })
    .click();
  await expect(panel(page)).toBeHidden();
  await expect(page.getByRole("heading", { name: /^Panel/ })).toBeVisible();
  await openToday(page);

  const search = await openSearch(page);
  await search.getByRole("textbox", { name: "search all items" }).fill(name);
  await search.getByRole("button", { name }).first().click();
  await expect(search.getByRole("group", { name: "edit item" })).toBeVisible();
  await expect(panel(page)).toBeHidden();
});

test("in a narrower window the list moves over, so the panel covers no row", async ({ page }) => {
  const name = uniqueName("a row that has to stay readable beside the panel");
  await start(page, [name]);
  await page.setViewportSize({ width: 900, height: 700 });
  await itemRow(page, name).click();
  const dialog = page.getByRole("dialog", { name: "edit item" });
  await expect
    .poll(async () => {
      const [row, edge] = [await itemRow(page, name).boundingBox(), await dialog.boundingBox()];
      return (edge?.x ?? 0) - ((row?.x ?? 0) + (row?.width ?? 0));
    })
    .toBeGreaterThanOrEqual(0);
});

test("making the window smaller saves what was typed, and items then open in the list", async ({
  page,
}) => {
  const name = uniqueName("resize");
  await start(page, [name]);
  await itemRow(page, name).click();
  await title(page).fill(`${name} typed`);
  await page.setViewportSize({ width: 700, height: 800 });
  await expect(panel(page)).toBeHidden();
  await expect(shownIn(page, `${name} typed`)).toBeVisible();
  await itemRow(page, `${name} typed`).click();
  await expect(page.locator("main").getByRole("group", { name: "edit item" })).toBeVisible();
  await expect(title(page)).toHaveValue(`${name} typed`);
  await expect(page.locator("[data-side-column]")).toHaveCount(0);
});

type Sample = { at: number; listMoved: boolean; panelLeft: number | null };

// one sample a frame until the named panel has finished arriving
async function watchArrival(page: Page, name: string, open: () => Promise<unknown>) {
  await page.evaluate((label) => {
    const heading = () => document.querySelector("main h1, main h2")?.getBoundingClientRect().x;
    const from = heading();
    const samples: Sample[] = [];
    const tick = () => {
      const panel =
        document.querySelector(`[role="dialog"][aria-label="${label}"]`) ??
        [...document.querySelectorAll('[role="dialog"]')].find((each) =>
          each.textContent?.startsWith(label)
        );
      samples.push({
        at: performance.now(),
        listMoved: heading() !== from,
        panelLeft: panel ? panel.getBoundingClientRect().x : null,
      });
      if (samples.length < 60) requestAnimationFrame(tick);
      else Object.assign(window, { arrival: samples });
    };
    requestAnimationFrame(tick);
  }, name);
  await open();
  await page.waitForFunction(() => "arrival" in window);
  return page.evaluate(() => {
    const { arrival } = window as unknown as { arrival: Sample[] };
    Reflect.deleteProperty(window, "arrival");
    return arrival;
  });
}

test("the first open of a panel comes with the list, not after it", async ({ page }) => {
  await start(page, [uniqueName("prompt")]);
  await page.reload();
  await page.waitForLoadState("networkidle");

  const samples = await watchArrival(page, "bucket settings", () =>
    page.getByRole("button", { name: "bucket settings" }).click()
  );
  const moved = samples.find((each) => each.listMoved);
  const shown = samples.find((each) => each.panelLeft !== null);
  expect(moved).toBeDefined();
  expect(shown).toBeDefined();
  expect((shown?.at ?? Infinity) - (moved?.at ?? 0)).toBeLessThan(150);
});

test("a panel taking another's place is there at once", async ({ page }) => {
  const name = uniqueName("inplace");
  await start(page, [name]);
  await itemRow(page, name).click();
  await expect(title(page)).toBeFocused();
  await page.waitForTimeout(400);

  const samples = await watchArrival(page, "bucket settings", () =>
    page.getByRole("button", { name: "bucket settings" }).click()
  );
  const lefts = samples.flatMap((each) => (each.panelLeft === null ? [] : [each.panelLeft]));
  expect(lefts.length).toBeGreaterThan(0);
  expect(new Set(lefts).size).toBe(1);
});
