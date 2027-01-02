import { test, expect } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  openEditForm,
  createAndSelectBucket,
  itemForm,
  itemRow,
  uniqueName,
  openDetail,
  saveEdit,
  closeNewItem,
} from "../helpers/buckets";

test.use({ storageState: authState("time-picker") });

test("a time can be picked from the list or typed, and is saved", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Times"));
  const title = uniqueName("dentist");

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: String(new Date().getDate()), exact: true }).click();

  await dialog.getByRole("button", { name: /^time: / }).click();
  const picker = page.getByRole("dialog", { name: "pick a time" });
  await picker
    .getByRole("group", { name: "times", exact: true })
    .getByRole("button", { name: "4:30 pm", exact: true })
    .click();
  await expect(dialog.getByRole("button", { name: "time: 4:30 pm" })).toBeVisible();
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await closeNewItem(page);
  await expect(itemRow(page, title)).toContainText("4:30 pm");

  await openEditForm(page, title);
  await dialog.getByRole("button", { name: /^time: / }).click();
  const typed = picker.getByRole("textbox", { name: "type a time" });
  await expect(typed).toHaveAttribute("placeholder", "hh:mm");
  await typed.pressSequentially("09");
  await expect(typed).toHaveValue("09:");
  await typed.pressSequentially("8");
  await expect(typed).toHaveValue("09:");
  await typed.pressSequentially("37");
  await expect(typed).toHaveValue("09:37");
  // p switches to pm, and the button says which it will be
  await typed.press("p");
  await expect(picker.getByRole("button", { name: "pm", exact: true })).toBeVisible();
  await typed.press("Enter");
  await expect(picker).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "time: 9:37 pm" })).toBeVisible();
  await saveEdit(dialog);
  await expect(itemRow(page, title)).toContainText("9:37 pm");

  await openEditForm(page, title);
  await dialog.getByRole("button", { name: /^time: / }).click();
  await typed.pressSequentially("5");
  await typed.press("Enter");
  await expect(dialog.getByRole("button", { name: "time: 5 pm" })).toBeVisible();
});

test("a date without a time shows as all day, and a time can be taken off again", async ({
  page,
}) => {
  const morning = new Date();
  morning.setHours(8, 0, 0, 0);
  await page.clock.setFixedTime(morning);
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("All day"));
  const title = uniqueName("pay rent");

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: "28", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "time: 9 am" })).toBeVisible();

  await dialog.getByRole("button", { name: /^time: / }).click();
  const picker = page.getByRole("dialog", { name: "pick a time" });
  await picker.getByRole("button", { name: "all day", exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "time: all day" })).toBeVisible();
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await closeNewItem(page);
  await expect(itemRow(page, title)).not.toContainText("9:00 am");

  await openEditForm(page, title);
  await expect(dialog.getByRole("button", { name: "time: all day" })).toBeVisible();
  await dialog.getByRole("button", { name: /^time: / }).click();
  await picker
    .getByRole("group", { name: "times", exact: true })
    .getByRole("button", { name: "6 am", exact: true })
    .click();
  await saveEdit(dialog);
  await expect(itemRow(page, title)).toContainText("6:00 am");
});

test("a date picked for today after 9am starts at the next half hour", async ({ page }) => {
  const evening = new Date();
  evening.setHours(21, 12, 0, 0);
  await page.clock.setFixedTime(evening);
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Tonight"));

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: String(evening.getDate()), exact: true }).click();
  await expect(dialog.getByRole("button", { name: "time: 9:30 pm" })).toBeVisible();
});

const times = (hours: number, minutes: number) => {
  const at = new Date();
  at.setHours(hours, minutes, 0, 0);
  return at;
};

test("quick times follow the clock, and the list opens at the chosen time", async ({ page }) => {
  await page.clock.setFixedTime(times(14, 10));
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Quick"));

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: String(new Date().getDate()), exact: true }).click();
  await dialog.getByRole("button", { name: /^time: / }).click();

  const picker = page.getByRole("dialog", { name: "pick a time" });
  const quick = picker.getByRole("group", { name: "quick times" }).getByRole("button");
  await expect(quick).toHaveText(["2:30 pm", "3:30 pm", "5:30 pm"]);
  const list = picker.getByRole("group", { name: "times", exact: true });
  await expect(list.getByRole("button", { name: "2:30 pm", exact: true })).toBeInViewport();
  await expect(list.getByRole("button", { name: "12 am", exact: true })).not.toBeInViewport();

  await quick.filter({ hasText: "5:30 pm" }).click();
  await expect(picker).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "time: 5:30 pm" })).toBeVisible();
  await dialog.getByRole("button", { name: /^time: / }).click();
  await expect(list.getByRole("button", { name: "5:30 pm", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});
