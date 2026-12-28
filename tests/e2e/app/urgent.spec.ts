import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  addItemButton,
  createAndSelectBucket,
  detailChip,
  itemRow,
  newItemForm,
  saveEdit,
  uniqueName,
} from "../helpers/buckets";

test.use({ storageState: authState("urgent") });

const title = (page: Page) => newItemForm(page).getByRole("combobox", { name: "title" });
const editor = (page: Page) => page.getByRole("group", { name: "edit item" });

test("an urgent item is marked in the list, and taking it off lasts too", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Urgent"));
  const name = uniqueName("take the medicine");
  await addItemButton(page).click();
  await title(page).pressSequentially(`${name} #urg`);
  await expect(page.getByRole("option", { name: /^urgent/ })).toHaveCount(0);
  await title(page).fill(name);
  await title(page).pressSequentially(" #tom");
  await page.keyboard.press("Enter");
  await title(page).pressSequentially(" #urg");
  await page.keyboard.press("Enter");

  await expect(title(page)).toHaveValue(name);
  await expect(title(page)).toBeFocused();
  await expect(detailChip(newItemForm(page), "urgent")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(itemRow(page, name)).toContainText("urgent");

  await itemRow(page, name).click();
  await detailChip(editor(page), "urgent").click();
  await expect(detailChip(editor(page), "urgent")).toHaveAttribute("aria-pressed", "false");
  await saveEdit(editor(page));
  await expect(itemRow(page, name)).not.toContainText("urgent");
  await page.reload();
  await expect(itemRow(page, name)).toBeVisible();
  await expect(itemRow(page, name)).not.toContainText("urgent");
});
