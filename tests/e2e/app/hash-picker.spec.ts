import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  addItem,
  addItemButton,
  createAndSelectBucket,
  detailChip,
  newItemForm,
  uniqueName,
} from "../helpers/buckets";

test.use({ storageState: authState("hash-picker") });

const title = (page: Page) => newItemForm(page).getByRole("combobox", { name: "title" });
const list = (page: Page) => newItemForm(page).getByRole("listbox", { name: "details" });

async function openNewItem(page: Page) {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Hash"));
  await addItemButton(page).click();
  await expect(title(page)).toBeFocused();
}

test("# opens the list under the title and Enter on a day sets it and clears the token", async ({
  page,
}) => {
  await openNewItem(page);

  await title(page).pressSequentially("pay bill #tom");
  await expect(list(page).getByRole("option")).toHaveText([/^tomorrow/]);
  await page.keyboard.press("Enter");

  await expect(list(page)).toHaveCount(0);
  await expect(title(page)).toHaveValue("pay bill");
  await expect(title(page)).toBeFocused();
  const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  await expect(newItemForm(page).getByRole("button", { name: /^date/ })).toContainText(tomorrow);
});

test("a typed time sets the clock and keeps typing in the title", async ({ page }) => {
  await openNewItem(page);

  await title(page).pressSequentially("call mum #tom");
  await page.keyboard.press("Enter");
  await title(page).pressSequentially(" #6pm");
  await expect(list(page).getByRole("option")).toHaveText([/^6 pm/]);
  await page.keyboard.press("Enter");

  await expect(title(page)).toHaveValue("call mum");
  await expect(newItemForm(page)).toContainText("6 pm");
  await expect(title(page)).toBeFocused();
});

test("a detail opens its editor with focus inside, and Esc hands the cursor back to the title", async ({
  page,
}) => {
  await openNewItem(page);

  await title(page).pressSequentially("water plants #tom");
  await page.keyboard.press("Enter");
  await title(page).pressSequentially(" #rep");
  await page.keyboard.press("Enter");

  const repeat = detailChip(newItemForm(page), "repeat");
  await expect(repeat).toHaveAttribute("aria-expanded", "true");
  await expect(title(page)).not.toBeFocused();
  await expect(newItemForm(page)).toHaveCount(1);

  await page.keyboard.press("Escape");

  await expect(newItemForm(page)).toBeVisible();
  await expect(repeat).toHaveAttribute("aria-expanded", "false");
  await expect(title(page)).toBeFocused();
});

test("Esc keeps the # as text and the list stays shut while the word is typed", async ({
  page,
}) => {
  await openNewItem(page);

  await title(page).pressSequentially("room #t");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await expect(newItemForm(page)).toBeVisible();

  await title(page).pressSequentially("o");
  await expect(list(page)).toHaveCount(0);
  await expect(title(page)).toHaveValue("room #to");
});

test("#1 priority and a # inside a word stay plain text", async ({ page }) => {
  await openNewItem(page);

  await title(page).pressSequentially("fix #1 priority");
  await expect(list(page)).toHaveCount(0);
  await title(page).pressSequentially(" in c#");
  await expect(list(page)).toHaveCount(0);
});

test("near the bottom of the screen the list opens above the title", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 440 });
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Hash"));
  for (let i = 1; i <= 6; i++) await addItem(page, uniqueName(`row ${i}`));
  await addItemButton(page).click();
  await expect(title(page)).toBeFocused();

  await title(page).pressSequentially("pay bill #");
  const box = await title(page).boundingBox();
  const listBox = await list(page).boundingBox();
  expect(box && listBox).toBeTruthy();
  expect(listBox?.y).toBeGreaterThanOrEqual(0);
  expect((listBox?.y ?? 0) + (listBox?.height ?? 0)).toBeLessThanOrEqual(box?.y ?? 0);
});

test("the usual repeats are one tap, and custom opens the full picker", async ({ page }) => {
  await openNewItem(page);
  await title(page).pressSequentially("water plants #tom");
  await page.keyboard.press("Enter");
  await title(page).pressSequentially(" #rep");
  await page.keyboard.press("Enter");

  const repeat = detailChip(newItemForm(page), "repeat");
  const choices = newItemForm(page).getByRole("group", { name: "repeat", exact: true });
  await expect(choices.getByRole("button")).toHaveText([
    "every day",
    "every weekday",
    "every weekend",
    /^every (mon|tue|wed|thu|fri|sat|sun)$/,
    /^monthly on the (\d+(st|nd|rd|th)|last day)$/,
    /^every \d+ [a-z]{3}$/,
    "custom",
  ]);

  await choices.getByRole("button", { name: "every weekend" }).click();
  await expect(repeat).toHaveAttribute("aria-label", "repeat: every weekend");
  await expect(repeat).toHaveAttribute("aria-expanded", "true");

  await choices.getByRole("button", { name: "custom" }).click();
  await expect(newItemForm(page).getByText("↺ repeats")).toBeVisible();

  await choices.getByRole("button", { name: "no repeat" }).click();
  await expect(repeat).toHaveAttribute("aria-label", "repeat");
  await expect(repeat).toHaveAttribute("aria-expanded", "false");
  await expect(title(page)).toBeFocused();
});

test("desktop shows cancel and add, and cancel drops the new row", async ({ page }) => {
  await openNewItem(page);
  await expect(newItemForm(page).getByRole("button", { name: "add", exact: true })).toBeDisabled();
  await title(page).pressSequentially("nothing");
  await newItemForm(page).getByRole("button", { name: "cancel", exact: true }).click();
  await expect(newItemForm(page)).toHaveCount(0);
});

test("a set chip has an x that clears it and leaves the cursor on the chip", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 720 });
  await openNewItem(page);
  await title(page).pressSequentially("water plants #tom");
  await page.keyboard.press("Enter");
  await title(page).pressSequentially(" #rep");
  await page.keyboard.press("Enter");
  await newItemForm(page).getByRole("button", { name: "every day" }).click();

  const repeat = detailChip(newItemForm(page), "repeat");
  await expect(repeat).toHaveAttribute("aria-label", "repeat: every day");
  await newItemForm(page).getByRole("button", { name: "remove repeat" }).click();

  await expect(repeat).toHaveAttribute("aria-label", "repeat");
  await expect(newItemForm(page).getByRole("button", { name: "remove repeat" })).toHaveCount(0);
  await expect(repeat).toBeFocused();
});
