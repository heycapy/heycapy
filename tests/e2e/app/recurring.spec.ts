import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  openEditForm,
  createAndSelectBucket,
  itemForm,
  itemRow,
  uniqueName,
  openDetail,
  detailChip,
  saveEdit,
  addMonthlyItemDueToday,
  selectBucket,
} from "../helpers/buckets";

test.use({ storageState: authState("recurring") });
test.describe.configure({ mode: "default" });

function itemDialog(page: Page) {
  return itemForm(page);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Recurring Test"));
});

test("repeats on picked weekdays, then on the last day of the month", async ({ page }) => {
  const title = uniqueName("gym");
  await addMonthlyItemDueToday(page, title);

  await openEditForm(page, title);
  const dialog = itemDialog(page);
  await openDetail(dialog, "repeat");
  await dialog.getByRole("button", { name: "custom", exact: true }).click();
  await dialog.getByRole("button", { name: "week", exact: true }).click();
  await expect(dialog.getByText("↺ every week · on the deadline's day")).toBeVisible();
  for (const day of ["mon", "wed", "fri"]) {
    await dialog.getByRole("button", { name: day, exact: true }).click();
  }
  await expect(dialog.getByText("↺ every week on mon, wed, fri")).toBeVisible();
  await saveEdit(dialog);
  await expect(dialog).not.toBeVisible();
  await expect(itemRow(page, title)).toContainText("↺ mon, wed, fri");

  await openEditForm(page, title);
  await openDetail(dialog, "repeat");
  await expect(dialog.getByRole("button", { name: "wed", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await dialog.getByRole("button", { name: "weekdays", exact: true }).click();
  await expect(dialog.getByText("↺ every weekday")).toBeVisible();
  await dialog.getByRole("button", { name: "month", exact: true }).click();
  await dialog.getByRole("button", { name: "the last day", exact: true }).click();
  await expect(dialog.getByText("↺ every month on the last day")).toBeVisible();
  await saveEdit(dialog);
  await expect(itemRow(page, title)).toContainText("↺ monthly, last day");
});

test("any repeat can end, after a while or on a day of its own", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2031-03-12T10:00:00"));
  await page.reload();
  const title = uniqueName("gym");
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemDialog(page);
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: "12", exact: true }).click();
  await openDetail(dialog, "repeat");
  const repeat = dialog.getByRole("group", { name: "repeat", exact: true });
  const ends = dialog.getByRole("group", { name: "ends", exact: true });
  await expect(ends).toHaveCount(0);

  await repeat.getByRole("button", { name: "every weekday" }).click();
  await expect(ends.getByRole("button", { name: "never" })).toHaveAttribute("aria-pressed", "true");
  await ends.getByRole("button", { name: "in 3 months · 12 jun" }).click();
  await repeat.getByRole("button", { name: "every day" }).click();
  await expect(detailChip(dialog, "repeat")).toHaveAccessibleName(
    "repeat: every day until 12 jun 2031"
  );
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).not.toBeVisible();

  await openEditForm(page, title);
  await openDetail(dialog, "repeat");
  await expect(repeat.getByRole("button", { name: "every day" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(ends.getByRole("button", { name: "in 3 months · 12 jun" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await ends.getByRole("button", { name: "never" }).click();
  await ends.getByRole("button", { name: "on a day…" }).click();
  await expect(page.getByRole("button", { name: "11", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "20", exact: true }).click();
  await expect(ends.getByRole("button", { name: "on 20 mar 2031" })).toBeVisible();
  await saveEdit(dialog);
  await expect(dialog).not.toBeVisible();

  await openEditForm(page, title);
  await expect(detailChip(dialog, "repeat")).toHaveAccessibleName(
    "repeat: every day until 20 mar 2031"
  );
});

test("repeating on the last day moves the date to the month's last day", async ({ page }) => {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const lastLabel = `${last.toLocaleString("en-US", { month: "short" })} ${last.getDate()}`;

  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemDialog(page);
  const title = uniqueName("pay rent");
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: "21", exact: true }).click();
  await openDetail(dialog, "repeat");
  await dialog.getByRole("button", { name: "custom", exact: true }).click();
  await dialog.getByRole("button", { name: "on", exact: true }).click();
  await dialog.getByRole("button", { name: "month", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "the 21st", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await dialog.getByRole("button", { name: "the last day", exact: true }).click();
  await expect(detailChip(dialog, "date")).toHaveAccessibleName(new RegExp(`^date: ${lastLabel}$`));

  await dialog.getByRole("button", { name: "add", exact: true }).click();
  const two = (n: number) => String(n).padStart(2, "0");
  const rowLabel = `${two(last.getDate())}/${two(last.getMonth() + 1)}/${two(last.getFullYear() % 100)}`;
  await expect(itemRow(page, title)).toContainText(rowLabel);
  await expect(itemRow(page, title)).toContainText("↺ monthly, last day");
  await expect(itemRow(page, title)).not.toContainText("next");
});

test("a birthdays bucket repeats every year, and takes a passed date as the next one", async ({
  page,
}) => {
  const name = uniqueName("Friends");
  await page
    .getByRole("button", { name: /new bucket|add bucket/i })
    .first()
    .click();
  await page.getByRole("button", { name: /^Birthdays/ }).click();
  await page.getByPlaceholder(/bucket name/i).fill(name);
  await page.getByRole("button", { name: "[ create bucket ]", exact: true }).click();
  await selectBucket(page, name);

  const title = uniqueName("mira");
  await page.getByRole("button", { name: "add item", exact: true }).click();
  const dialog = itemForm(page);
  await dialog.locator("textarea").first().fill(title);
  await openDetail(dialog, "date");
  await page.getByRole("button", { name: "previous month" }).click();
  await page.getByRole("button", { name: "15", exact: true }).click();
  await expect(detailChip(dialog, "repeat")).toContainText(/year/);
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(dialog).not.toBeVisible();

  await expect(itemRow(page, title)).toContainText("↺ yearly");
  await expect(itemRow(page, title)).not.toContainText(/late|overdue|ago/);
  const lastMonth = new Date();
  lastMonth.setDate(15);
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  const next = new Date(lastMonth.getFullYear() + 1, lastMonth.getMonth(), 15);
  const saved = await page.evaluate(async (wanted) => {
    const response = await fetch("/api/v1/sync/pull?cursor=0&limit=1000", {
      headers: { "x-sync-protocol": "1" },
    });
    const body = (await response.json()) as {
      records: { entity: string; data: { title?: string; deadline?: string } }[];
    };
    return body.records.find((r) => r.entity === "item" && r.data.title === wanted)?.data.deadline;
  }, title);
  expect(new Date(saved ?? 0).getFullYear()).toBe(next.getFullYear());
  expect(new Date(saved ?? 0).getMonth()).toBe(next.getMonth());
});
