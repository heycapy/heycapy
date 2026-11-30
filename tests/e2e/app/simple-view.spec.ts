import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  addItem,
  addItemButton,
  createAndSelectBucket,
  createBucket,
  itemTick,
  uniqueName,
} from "../helpers/buckets";
import { field, option } from "../helpers/settings";

test.use({ storageState: authState("simple-view") });
test.describe.configure({ mode: "serial" });

const PHONE = { width: 390, height: 844 };

async function setSimpleView(page: Page, on: boolean) {
  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  const tweaks = page.getByRole("dialog", { name: "tweaks" });
  await tweaks.getByRole("button", { name: "accessibility", exact: true }).click();
  await option(field(tweaks, "simple view"), on ? "on" : "off").click();
  if (on) await expect(page.locator("html")).toHaveAttribute("data-simple", "");
  else await expect(page.locator("html")).not.toHaveAttribute("data-simple");
  await page.keyboard.press("Escape");
  await expect(tweaks).not.toBeVisible();
}

async function width(locator: ReturnType<Page["locator"]>) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on screen");
  return box.width;
}

test("simple view shows one list with big controls, switches lists, and stays after a reload", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const first = uniqueName("Groceries");
  const second = uniqueName("Chores");
  await createBucket(page, second);
  await createAndSelectBucket(page, first);
  const title = uniqueName("milk");
  await addItem(page, title);
  const normalTick = await width(itemTick(page, title));
  const normalAdd = await width(addItemButton(page));

  await setSimpleView(page, true);
  await expect(page.locator('nav[aria-label="buckets"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: first })).toBeVisible();
  await expect(page.getByText("1 to do", { exact: true })).toBeVisible();
  expect(await width(itemTick(page, title))).toBeGreaterThan(normalTick);
  expect(await width(addItemButton(page))).toBeGreaterThan(normalAdd);
  expect(await width(addItemButton(page))).toBeGreaterThan(PHONE.width * 0.8);

  await page.getByRole("button", { name: "change list", exact: true }).click();
  await page.getByRole("button", { name: second, exact: true }).click();
  await expect(page.getByRole("heading", { name: second })).toBeVisible();
  await expect(page.getByText("0 to do", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-simple", "");
  await expect(page.getByRole("heading", { name: second })).toBeVisible();

  await setSimpleView(page, false);
  await expect(page.locator("html")).not.toHaveAttribute("data-simple");
  await expect(page.locator('nav[aria-label="buckets"]')).toBeVisible();
});
