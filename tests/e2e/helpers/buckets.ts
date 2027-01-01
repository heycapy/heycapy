import { expect, type Locator, type Page } from "@playwright/test";

export function uniqueName(prefix: string): string {
  return `${prefix} ${Date.now()}${process.env.TEST_PARALLEL_INDEX}`;
}

export async function openNewBucketModal(page: Page): Promise<void> {
  await startNewBucket(page);
  await page.getByRole("button", { name: /^Blank/ }).click();
  await expect(page.getByPlaceholder(/bucket name/i)).toBeVisible();
}

export async function createBucket(page: Page, name: string): Promise<void> {
  await openNewBucketModal(page);
  await page.getByPlaceholder(/bucket name/i).fill(name);
  await page.getByRole("button", { name: "[ create bucket ]", exact: true }).click();
  await expect(page.getByPlaceholder(/bucket name/i)).not.toBeVisible();
  await expect(activeBucketTitle(page)).toHaveText(name);
}

export async function selectBucket(page: Page, name: string): Promise<void> {
  await openBuckets(page);
  await bucketRow(page, name).click();
  await expect(activeBucketTitle(page)).toHaveText(name);
}

export async function createAndSelectBucket(page: Page, name: string): Promise<void> {
  await createBucket(page, name);
  await selectBucket(page, name);
}

export function bucketSwitcher(page: Page) {
  return page.getByRole("button", { name: /, switch bucket$/ });
}

export function bucketList(page: Page) {
  return page.getByRole("navigation", { name: "buckets" });
}

export async function openBuckets(page: Page): Promise<Locator> {
  const list = bucketList(page);
  if (!(await list.isVisible())) await bucketSwitcher(page).click();
  await expect(list).toBeVisible();
  return list;
}

export async function closeBuckets(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(bucketList(page)).toBeHidden();
}

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Its name goes on with the counts, "bills, 3 open, 1 late"
export function bucketRow(page: Page, name: string) {
  return bucketList(page).getByRole("button", { name: new RegExp(`^${literal(name)}(,|$)`) });
}

export async function expectListed(page: Page, name: string, listed = true): Promise<void> {
  const none = page.getByText("no buckets yet.");
  await expect(bucketSwitcher(page).or(none)).toBeVisible();
  if (!listed && (await none.isVisible())) return;
  await openBuckets(page);
  await expect(bucketRow(page, name)).toHaveCount(listed ? 1 : 0);
  await closeBuckets(page);
}

export async function openToday(page: Page): Promise<void> {
  await openBuckets(page);
  await bucketRow(page, "today").click();
  await expect(activeBucketTitle(page)).toHaveText("today");
}

export async function openSearch(page: Page): Promise<Locator> {
  await openBuckets(page);
  await bucketRow(page, "search").click();
  const search = page.getByRole("dialog", { name: "search" });
  await expect(search).toBeVisible();
  return search;
}

// Without any bucket the page itself has the button, and no list
export async function startNewBucket(page: Page): Promise<void> {
  const create = page.getByRole("button", { name: /new bucket/ });
  await expect(create.or(bucketSwitcher(page)).first()).toBeVisible();
  if (!(await create.isVisible())) await openBuckets(page);
  await create.click();
}

export function activeBucketTitle(page: Page) {
  return page.locator("main h2");
}

export async function addItem(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const form = newItemForm(page);
  await expect(form).toBeVisible();
  await form.locator("textarea").first().fill(title);
  await form.getByRole("button", { name: "add", exact: true }).click();
  await closeNewItem(page);
  await expect(itemRow(page, title)).toBeVisible();
}

// In the side panel the form empties and stays for the next one; in the list it folds away
export async function closeNewItem(page: Page): Promise<void> {
  const form = newItemForm(page);
  await expect
    .poll(async () => {
      if (!(await form.isVisible())) return true;
      return (await form.locator("textarea").first().inputValue()) === "";
    })
    .toBe(true);
  if (await form.isVisible()) await page.keyboard.press("Escape");
  await expect(form).not.toBeVisible();
}

export function newItemForm(page: Page) {
  return page.getByRole("group", { name: "new item", exact: true });
}

export function inlineEditor(page: Page) {
  return page.getByRole("group", { name: "edit item", exact: true });
}

// An item opens in a panel beside the list, or in its own row where there is no room for one
export function editForm(page: Page) {
  return inlineEditor(page);
}

// A new item is a row at the end of the list, the same editor as an open item
export function itemForm(page: Page) {
  return editForm(page).or(newItemForm(page));
}

export async function saveEdit(form: Locator): Promise<void> {
  await form.page().keyboard.press("ControlOrMeta+Enter");
}

export function itemRow(page: Page, title: string) {
  return page.getByRole("button", { name: title });
}

export async function openEditForm(page: Page, title: string): Promise<void> {
  await itemRow(page, title).click();
  await expect(inlineEditor(page)).toBeVisible();
}

export async function deleteFromMenu(page: Page, title: string): Promise<void> {
  const menu = await openItemMenu(page, title);
  await menu.getByRole("button", { name: "delete" }).click();
}

export async function openBucketOnPhone(page: Page, name: string): Promise<void> {
  await page.goto("/");
  await createAndSelectBucket(page, name);
  await page.setViewportSize({ width: 390, height: 844 });
}

export function addItemButton(page: Page) {
  return page.getByRole("button", { name: "add item", exact: true });
}

export function itemMenu(page: Page, title: string) {
  return page.getByRole("dialog", { name: title });
}

export function itemRowContainer(page: Page, title: string) {
  return itemRow(page, title).locator("xpath=..");
}

export function itemTick(page: Page, title: string) {
  return page.getByRole("checkbox", { name: title, exact: true });
}

export async function openItemMenu(page: Page, title: string) {
  await itemRowContainer(page, title).getByRole("button", { name: "item menu" }).click();
  await expect(itemMenu(page, title)).toBeVisible();
  return itemMenu(page, title);
}

// The reminder details live one tap into the item's menu
export async function openReminderDetails(page: Page, title: string) {
  const menu = await openItemMenu(page, title);
  await menu.getByRole("button", { name: /^reminders/ }).click();
  return menu.getByRole("region", { name: "reminders" });
}

export async function untilStill(page: Page, target: Locator): Promise<void> {
  await expect
    .poll(async () => {
      const at = (await target.boundingBox())?.y;
      await page.waitForTimeout(100);
      return at !== undefined && at === (await target.boundingBox())?.y;
    })
    .toBe(true);
}

export function detailChip(form: Locator, name: string) {
  return form
    .getByRole("group", { name: /^item (details|fields)$/ })
    .getByRole("button", { name: new RegExp(`^${name}(:|$)`) });
}

export async function openDetail(form: Locator, name: string): Promise<void> {
  const chip = detailChip(form, name);
  if ((await chip.getAttribute("aria-expanded")) !== "true") await chip.click();
  await expect(chip).toHaveAttribute("aria-expanded", "true");
}

// The assignee field is a multi-select: switches people on or off until only `only` is on, or everyone
// is when it's null
export async function assignOnly(form: Locator, only: string | RegExp | null): Promise<void> {
  await openDetail(form, "assignee");
  const field = form.getByText("assigned to", { exact: true }).locator("..");
  const buttons = field.getByRole("button");
  const wanted = only === null ? null : field.getByRole("button", { name: only });
  const count = await buttons.count();
  for (let i = 0; i < count; i++) {
    const button = buttons.nth(i);
    const shouldBeOn = wanted === null || (await button.and(wanted).count()) > 0;
    const isOn = (await button.getAttribute("aria-pressed")) === "true";
    if (isOn !== shouldBeOn) await button.click();
  }
}

// What the server holds for an item, read the way a device downloads it: "active", "completed",
// with ":trashed" once deleted, or null when it has never arrived. Offline writes reach the server
// a moment after the click, so a test that depends on it polls this
export async function serverState(page: Page, title: string) {
  return (await serverStates(page, title))[0] ?? null;
}

// Every item with that title, a repeating item leaves a completed one and the next one
export function serverStates(page: Page, title: string) {
  return page.evaluate(async (name) => {
    const response = await fetch("/api/v1/sync/pull?cursor=0&limit=1000", {
      headers: { "x-sync-protocol": "1" },
    });
    const body = (await response.json()) as {
      records: {
        entity: string;
        data: { title?: string; status?: string; deletedAt?: string | null };
      }[];
    };
    return body.records
      .filter((r) => r.entity === "item" && r.data.title === name)
      .map((r) => `${r.data.status}${r.data.deletedAt ? ":trashed" : ""}`)
      .sort();
  }, title);
}

export async function addMonthlyItemDueToday(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: String(new Date().getDate()), exact: true }).click();
  await openDetail(dialog, "repeat");
  await dialog.getByRole("button", { name: "custom", exact: true }).click();
  await dialog.getByRole("button", { name: "on", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "on", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await closeNewItem(page);
  await expect(itemRow(page, title)).toBeVisible();
}
