import { test, expect, type Locator, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  editForm,
  openEditForm,
  addItem,
  createAndSelectBucket,
  itemForm,
  itemRow,
  uniqueName,
  openDetail,
  detailChip,
} from "../helpers/buckets";
import {
  choose,
  closeDialog,
  expectSelected,
  expectValue,
  goBack,
  openPage,
  openSettings,
  option,
  saveSettings,
  switchRow,
} from "../helpers/settings";

test.use({ storageState: authState("schema") });
test.describe.configure({ mode: "default" });

async function openSchema(page: Page): Promise<Locator> {
  return openSettings(page, "fields");
}

function fieldRows(schema: Locator): Locator {
  return schema.locator("[data-field-idx]");
}

async function addField(schema: Locator, name: string): Promise<Locator> {
  await schema.getByRole("button", { name: "add field" }).click();
  const row = fieldRows(schema).last();
  await row.getByPlaceholder("field name").fill(name);
  return row;
}

function itemDialog(page: Page): Locator {
  return itemForm(page);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Schema Test"));
});

test("starts with no fields", async ({ page }) => {
  const schema = await openSchema(page);
  await expect(schema.getByText(/^no fields defined/)).toBeVisible();
  await expect(fieldRows(schema)).toHaveCount(0);
});

test("a saved field persists and shows up in the item dialog and list", async ({ page }) => {
  let schema = await openSchema(page);
  await addField(schema, "Where");
  await saveSettings(schema);

  schema = await openSchema(page);
  await expect(fieldRows(schema)).toHaveCount(1);
  await expect(fieldRows(schema).first().getByPlaceholder("field name")).toHaveValue("Where");
  await closeDialog(schema);

  const title = uniqueName("meeting");
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemDialog(page);
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "Where");
  await dialog.getByPlaceholder("Where").fill("office");
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).not.toBeVisible();

  await expect(itemRow(page, title)).toBeVisible();
  await expect(itemRow(page, title)).toContainText("office");
});

test("a renamed field keeps its values, and its old name can be used again", async ({ page }) => {
  let schema = await openSchema(page);
  await addField(schema, "Amount");
  await saveSettings(schema);

  const title = uniqueName("netflix");
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemDialog(page);
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "Amount");
  await dialog.getByPlaceholder("Amount").fill("499");
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(itemRow(page, title)).toContainText("499");

  schema = await openSchema(page);
  await fieldRows(schema).first().getByPlaceholder("field name").fill("Price");
  await addField(schema, "Amount");
  await saveSettings(schema);
  await page.reload();
  await expect(itemRow(page, title)).toContainText("499");

  await openEditForm(page, title);
  await openDetail(editForm(page), "Price");
  await expect(editForm(page).getByPlaceholder("Price")).toHaveValue("499");
  await openDetail(editForm(page), "Amount");
  await expect(editForm(page).getByPlaceholder("Amount")).toHaveValue("");
});

test("a field without a name blocks saving", async ({ page }) => {
  const schema = await openSchema(page);
  await schema.getByRole("button", { name: "add field" }).click();
  await option(schema, "[ save ]").click();

  await expect(schema.getByText("field name is required")).toBeVisible();
  await expect(schema).toBeVisible();

  await fieldRows(schema).first().getByPlaceholder("field name").fill("Amount");
  await expect(schema.getByText("field name is required")).not.toBeVisible();
});

test("removing a field drops it from the schema", async ({ page }) => {
  let schema = await openSchema(page);
  await addField(schema, "Keep");
  await addField(schema, "Drop");
  await fieldRows(schema).last().getByRole("button", { name: "remove field" }).click();
  await expect(fieldRows(schema)).toHaveCount(1);
  await saveSettings(schema);

  schema = await openSchema(page);
  await expect(fieldRows(schema)).toHaveCount(1);
  await expect(fieldRows(schema).first().getByPlaceholder("field name")).toHaveValue("Keep");
});

test("fields can be reordered with up and down", async ({ page }) => {
  let schema = await openSchema(page);
  await addField(schema, "First");
  await addField(schema, "Second");

  const firstRow = fieldRows(schema).first();
  await expect(firstRow.getByRole("button", { name: "[ up ]", exact: true })).toBeDisabled();
  await firstRow.getByRole("button", { name: "[ down ]", exact: true }).click();
  await expect(fieldRows(schema).first().getByPlaceholder("field name")).toHaveValue("Second");
  await saveSettings(schema);

  schema = await openSchema(page);
  await expect(fieldRows(schema).first().getByPlaceholder("field name")).toHaveValue("Second");
  await expect(fieldRows(schema).last().getByPlaceholder("field name")).toHaveValue("First");
});

test("a required field must be filled before adding an item", async ({ page }) => {
  const schema = await openSchema(page);
  const row = await addField(schema, "Amount");
  await option(row, "required").click();
  await expectSelected(option(row, "required"));
  await saveSettings(schema);

  const title = uniqueName("missing amount");
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemDialog(page);
  await dialog.locator("textarea").first().fill(title);
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(detailChip(dialog, "Amount")).toHaveClass(/text-destructive/);
  await expect(dialog).toBeVisible();

  await openDetail(dialog, "Amount");
  await expect(dialog.getByText("Amount is required")).toBeVisible();
  await dialog.getByPlaceholder("Amount").fill("12");
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).not.toBeVisible();
});

test("saving fields keeps notification triggers set in settings", async ({ page }) => {
  const settings = await openSettings(page, "reminders");
  await choose(settings, "tell me when it's overdue", "yes");
  await choose(settings, "then every", "4 hours");
  await goBack(settings);
  await openPage(settings, "advanced", "add items from other apps");
  await option(switchRow(settings, "tell me when one arrives"), "on").click();
  await saveSettings(settings);

  const schema = await openSchema(page);
  await addField(schema, "Note");
  await saveSettings(schema);

  const reopened = await openSettings(page, "reminders");
  await expectValue(reopened, "tell me when it's overdue", "yes");
  await expectValue(reopened, "then every", "4 hours");
  await goBack(reopened);
  await openPage(reopened, "advanced", "add items from other apps");
  await expectSelected(option(switchRow(reopened, "tell me when one arrives"), "on"));
});

test("new fields can be added to a bucket that already has items", async ({ page }) => {
  const title = uniqueName("existing item");
  await addItem(page, title);

  const schema = await openSchema(page);
  await addField(schema, "Priority");
  await saveSettings(schema);

  await openEditForm(page, title);
  await openDetail(editForm(page), "Priority");
  await expect(editForm(page).getByPlaceholder("Priority")).toBeVisible();
});
