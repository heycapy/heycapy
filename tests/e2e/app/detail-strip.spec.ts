import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  addItemButton,
  detailChip,
  newItemForm,
  openBucketOnPhone,
  uniqueName,
} from "../helpers/buckets";
import { fakeKeyboard } from "../helpers/touch";

test.use({ storageState: authState("detail-strip"), hasTouch: true });

const strip = (page: Page) => page.getByRole("toolbar", { name: "quick details" });
const title = (page: Page) => newItemForm(page).getByRole("combobox", { name: "title" });

async function openNewItem(page: Page) {
  await openBucketOnPhone(page, uniqueName("Strip"));
  await addItemButton(page).tap();
  await expect(title(page)).toBeFocused();
}

test("the strip offers days, and once a day is set the times, without closing the editor", async ({
  page,
}) => {
  await openNewItem(page);
  await expect(strip(page).getByRole("button")).toHaveText(["today", "tomorrow", "weekend"]);

  await strip(page).getByRole("button", { name: "tomorrow" }).tap();
  await expect(newItemForm(page)).toBeVisible();
  await expect(title(page)).toBeFocused();
  await expect(strip(page).getByRole("button", { name: "9 am" })).toBeVisible();
  await expect(strip(page).getByRole("button", { name: "tomorrow" })).toHaveCount(0);

  await strip(page).getByRole("button", { name: "6 pm" }).tap();
  await expect(newItemForm(page)).toContainText("6 pm");
  await expect(strip(page).getByRole("button", { name: "tomorrow" })).toHaveCount(0);
  await expect(title(page)).toBeFocused();
});

test("# puts a # in the title and opens the details in a drawer", async ({ page }) => {
  await openNewItem(page);
  await title(page).fill("water plants");
  await strip(page).getByRole("button", { name: "tomorrow" }).tap();
  await expect(strip(page).getByRole("button").first()).toHaveAccessibleName("all details");
  await strip(page).getByRole("button", { name: "all details" }).tap();

  await expect(title(page)).toHaveValue("water plants #");
  await expect(title(page)).toBeFocused();
  const list = page.getByRole("listbox", { name: "details" });
  await expect(list).toBeVisible();
  await expect(newItemForm(page).getByRole("listbox")).toHaveCount(0);
  await expect(list.getByRole("option", { name: /^repeat/ })).toBeVisible();
  await expect(list.getByRole("option", { name: /^(today|tomorrow|weekend|9 am)/ })).toHaveCount(0);
  await expect(list).toHaveCSS("border-top-width", "0px");
});

test("a detail from the strip opens its editor in the drawer and hands the cursor back", async ({
  page,
}) => {
  await openNewItem(page);
  await strip(page).getByRole("button", { name: "tomorrow" }).tap();
  await strip(page).getByRole("button", { name: "repeat" }).tap();

  const drawer = page.getByRole("group", { name: "repeat", exact: true });
  await expect(drawer.getByRole("button", { name: "every day" })).toBeVisible();
  await expect(newItemForm(page)).toBeVisible();

  await drawer.getByRole("button", { name: "every day" }).tap();
  await expect(detailChip(newItemForm(page), "repeat")).toHaveAttribute(
    "aria-label",
    "repeat: every day"
  );
  await expect(page.getByRole("group", { name: "ends", exact: true })).toBeVisible();

  await drawer.getByRole("button", { name: "no repeat" }).tap();
  await expect(drawer).toHaveCount(0);
  await expect(title(page)).toBeFocused();
});

test("the strip rides above the keyboard", async ({ page }) => {
  await fakeKeyboard(page);
  await openNewItem(page);

  await page.evaluate(() =>
    (window as unknown as { setKeyboard: (px: number) => void }).setKeyboard(300)
  );
  await expect
    .poll(async () => {
      const box = await strip(page).boundingBox();
      return box ? Math.round(box.y + box.height) : 0;
    })
    .toBe(844 - 300);
});

test("a tap outside still closes the editor, and the strip goes with it", async ({ page }) => {
  await openNewItem(page);
  await page.touchscreen.tap(10, 10);
  await expect(newItemForm(page)).toBeHidden();
  await expect(strip(page)).toHaveCount(0);
});

test("the strip is only for phones", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(strip(page)).toHaveCount(0);
});
