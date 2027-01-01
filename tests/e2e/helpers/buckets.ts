import { expect, type Locator, type Page } from "@playwright/test";

export function uniqueName(prefix: string): string {
  return `${prefix} ${Date.now()}${process.env.TEST_PARALLEL_INDEX}`;
}

export async function openNewBucketModal(page: Page): Promise<void> {
  await page
    .getByRole("button", { name: /new bucket|add bucket/i })
    .first()
    .click();
  await page.getByRole("button", { name: /^Blank/ }).click();
  await expect(page.getByPlaceholder(/bucket name/i)).toBeVisible();
}

export async function createBucket(page: Page, name: string): Promise<void> {
  await openNewBucketModal(page);
  await page.getByPlaceholder(/bucket name/i).fill(name);
  await page.getByRole("button", { name: "[ create bucket ]", exact: true }).click();
  await expect(page.getByPlaceholder(/bucket name/i)).not.toBeVisible();
  await expect(bucketTab(page, name)).toBeVisible();
}

export async function selectBucket(page: Page, name: string): Promise<void> {
  await bucketTab(page, name).click();
  await expect(activeBucketTitle(page)).toHaveText(name);
  await expect(page.locator("main h2")).toHaveText(name);
}

export async function createAndSelectBucket(page: Page, name: string): Promise<void> {
  await createBucket(page, name);
  await selectBucket(page, name);
}

export function bucketTab(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

export function activeBucketTitle(page: Page) {
  return page.locator('nav[aria-label="buckets"] [aria-current="page"]');
}

export async function addItem(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const form = newItemForm(page);
  await expect(form).toBeVisible();
  await form.locator("textarea").first().fill(title);
  await form.getByRole("button", { name: "add", exact: true }).click();
  await expect(form).not.toBeVisible();
  await expect(itemRow(page, title)).toBeVisible();
}

export function newItemForm(page: Page) {
  return page.getByRole("group", { name: "new item", exact: true });
}

export function inlineEditor(page: Page) {
  return page.getByRole("group", { name: "edit item", exact: true });
}

// An item opens in place in its bucket's list, and in the drawer from Today and search
export function editForm(page: Page) {
  return page.getByRole("dialog", { name: "edit item", exact: true }).or(inlineEditor(page));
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
  await expect(dialog).not.toBeVisible();
  await expect(itemRow(page, title)).toBeVisible();
}
