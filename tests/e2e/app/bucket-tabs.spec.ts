import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  activeBucketTitle,
  bucketTab,
  createAndSelectBucket,
  itemTick,
  openBucketOnPhone,
  uniqueName,
} from "../helpers/buckets";
import { expectSelected, field, option, settingsDialog } from "../helpers/settings";
import { login, uniqueEmail } from "../helpers/login";
import { daysFromNow, enableWebhook, postItem } from "../helpers/webhook";

test.use({ storageState: authState("bucket-tabs") });

function tabs(page: Page) {
  return page.getByRole("navigation", { name: "buckets" });
}

function gear(page: Page) {
  return page.getByRole("button", { name: "bucket settings", exact: true });
}

test("today and every bucket are tabs; the active one has the gear", async ({ page }) => {
  await page.goto("/");
  const first = uniqueName("Tab one");
  const second = uniqueName("Tab two");
  await createAndSelectBucket(page, first);
  await createAndSelectBucket(page, second);

  await expect(activeBucketTitle(page)).toHaveText(second);
  await expect(gear(page)).toHaveCount(1);
  await bucketTab(page, first).click();
  await expect(activeBucketTitle(page)).toHaveText(first);
  await expect(bucketTab(page, second)).not.toHaveAttribute("aria-current");

  await gear(page).click();
  await expect(settingsDialog(page)).toContainText(`bucket settings ${first}`);
  await page.keyboard.press("Escape");
  await expect(settingsDialog(page)).toBeHidden();

  await tabs(page).getByRole("button", { name: "today", exact: true }).click();
  await expect(activeBucketTitle(page)).toHaveText("today");
  await expect(gear(page)).toHaveCount(0);

  await tabs(page).getByRole("button", { name: "new bucket", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Blank/ })).toBeVisible();
});

test("a late item marks its bucket and today, and the mark goes once it's done", async ({
  page,
}) => {
  await page.goto("/");
  const quiet = uniqueName("Quiet");
  await createAndSelectBucket(page, quiet);
  const bucket = uniqueName("Late");
  await createAndSelectBucket(page, bucket);
  const webhook = await enableWebhook(page);
  const late = uniqueName("late one");
  for (const body of [
    { title: late, deadline: daysFromNow(-2) },
    { title: uniqueName("later one"), deadline: daysFromNow(3) },
  ]) {
    expect((await postItem(page.request, webhook, body)).status()).toBe(201);
  }
  await page.reload();

  await expect(bucketTab(page, bucket)).toHaveAttribute("data-late", "true");
  await expect(bucketTab(page, bucket)).toHaveAccessibleDescription("has late items");
  await expect(tabs(page).getByRole("button", { name: "today", exact: true })).toHaveAttribute(
    "data-late",
    "true"
  );
  await expect(bucketTab(page, quiet)).not.toHaveAttribute("data-late");

  await itemTick(page, late).click();
  await expect(bucketTab(page, bucket)).not.toHaveAttribute("data-late");
});

test("the tabs stay at the top while a long list scrolls", async ({ page }) => {
  await page.goto("/");
  const bucket = uniqueName("Long");
  await createAndSelectBucket(page, bucket);
  const webhook = await enableWebhook(page);
  const last = uniqueName("item 30");
  for (let n = 1; n <= 30; n++) {
    const title = n === 30 ? last : uniqueName(`item ${n}`);
    expect((await postItem(page.request, webhook, { title })).status()).toBe(201);
  }
  await page.setViewportSize({ width: 390, height: 600 });
  await page.reload();

  await page.getByRole("button", { name: last }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: last })).toBeInViewport();
  await expect(bucketTab(page, bucket)).toBeInViewport();
  expect((await tabs(page).boundingBox())?.y).toBeLessThanOrEqual(60);
});

test("a mouse wheel over the tabs scrolls them sideways", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await page.goto("/");
  for (let n = 1; n <= 6; n++) await createAndSelectBucket(page, uniqueName(`Wheel ${n}`));
  const strip = tabs(page).locator(".scrollbar-hide");
  const scrollLeft = () => strip.evaluate((el) => el.scrollLeft);
  await expect.poll(scrollLeft).toBeGreaterThan(0);

  const before = await scrollLeft();
  const box = await strip.boundingBox();
  await page.mouse.move(
    (box?.x ?? 0) + (box?.width ?? 0) / 2,
    (box?.y ?? 0) + (box?.height ?? 0) / 2
  );
  await page.mouse.wheel(0, -120);
  await expect.poll(scrollLeft).toBeLessThan(before);
  const left = await scrollLeft();
  await page.mouse.wheel(0, 120);
  await expect.poll(scrollLeft).toBeGreaterThan(left);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true });

  test("the tabs scroll, search stays put, and every tab is easy to tap", async ({ page }) => {
    const names = [uniqueName("Scroll a"), uniqueName("Scroll b"), uniqueName("Scroll c")];
    await page.goto("/");
    for (const name of names) await createAndSelectBucket(page, name);
    await openBucketOnPhone(page, uniqueName("Scroll d"));
    await page.reload();

    const search = page.getByRole("button", { name: "search", exact: true });
    const before = await search.boundingBox();
    await expect(activeBucketTitle(page)).toBeInViewport();
    const today = tabs(page).getByRole("button", { name: "today", exact: true });
    await today.scrollIntoViewIfNeeded();
    await today.tap();
    await expect(activeBucketTitle(page)).toHaveText("today");
    expect(await search.boundingBox()).toEqual(before);

    for (const control of [search, today, bucketTab(page, names[0])]) {
      expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("your avatar opens the menu, and tweaks from it", async ({ page }) => {
    await openBucketOnPhone(page, uniqueName("Avatar"));
    await page.getByRole("button", { name: "your menu", exact: true }).tap();
    await page.getByRole("button", { name: "tweaks", exact: true }).tap();
    await expect(page.getByRole("dialog", { name: "tweaks" })).toBeVisible();
  });
});

async function tabOrder(page: Page, names: string[]): Promise<string[]> {
  const shown = await tabs(page).getByRole("button").allTextContents();
  return shown.map((text) => text.trim()).filter((text) => names.includes(text));
}

async function dragTab(page: Page, name: string, onto: string, { hold }: { hold: boolean }) {
  const from = await bucketTab(page, name).boundingBox();
  const to = await bucketTab(page, onto).boundingBox();
  if (!from || !to) throw new Error("tab not on screen");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  const lifted = bucketTab(page, name).locator("xpath=ancestor::*[@data-lifted][1]");
  if (hold) {
    await page.waitForTimeout(500);
    await expect(lifted).toHaveCount(1);
  }
  await page.mouse.move(to.x + 4, to.y + to.height / 2, { steps: 12 });
  if (!hold) await expect(lifted).toHaveCount(0);
  await page.mouse.up();
  await expect(lifted).toHaveCount(0);
}

async function markColor(page: Page, name: string): Promise<string> {
  await bucketTab(page, name).click();
  return bucketTab(page, name)
    .locator("span[aria-hidden]")
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
}

test("a tab held for a moment drags to a new place, kept after a reload", async ({ page }) => {
  await page.context().clearCookies();
  await login(page, uniqueEmail("e2e-tab-order"));
  const names = [uniqueName("Order a"), uniqueName("Order b"), uniqueName("Order c")];
  for (const name of names) await createAndSelectBucket(page, name);
  await expect.poll(() => tabOrder(page, names)).toEqual(names);
  const colorOfLast = await markColor(page, names[2]);

  await dragTab(page, names[2], names[0], { hold: false });
  await page.waitForTimeout(300);
  expect(await tabOrder(page, names)).toEqual(names);

  const saved = page.waitForResponse(
    (r) => r.request().method() === "POST" && (r.request().postData() ?? "").startsWith("[[")
  );
  await dragTab(page, names[2], names[0], { hold: true });
  const moved = [names[2], names[0], names[1]];
  await expect.poll(() => tabOrder(page, names)).toEqual(moved);
  await saved;

  await page.reload();
  await expect.poll(() => tabOrder(page, names)).toEqual(moved);
  expect(await markColor(page, names[2])).toBe(colorOfLast);

  await bucketTab(page, names[1]).click();
  await expect(activeBucketTitle(page)).toHaveText(names[1]);
});

test("bucket order sorts the tabs a to z or oldest first, and dragging a tab switches back to custom", async ({
  page,
}) => {
  await page.context().clearCookies();
  await login(page, uniqueEmail("e2e-tab-sort"));
  const stamp = Date.now();
  const names = [`${stamp} Cc`, `${stamp} Aa`, `${stamp} Bb`];
  for (const name of names) await createAndSelectBucket(page, name);
  await expect.poll(() => tabOrder(page, names)).toEqual(names);

  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  const tweaks = page.getByRole("dialog", { name: "tweaks" });
  const order = field(tweaks, "bucket order");
  await option(order, "a to z").click();
  const alpha = [names[1], names[2], names[0]];
  await expect.poll(() => tabOrder(page, names)).toEqual(alpha);
  await page.reload();
  await expect.poll(() => tabOrder(page, names)).toEqual(alpha);

  await option(field(await openTweaks(page), "bucket order"), "oldest first").click();
  await expect.poll(() => tabOrder(page, names)).toEqual(names);

  await option(field(tweaks, "bucket order"), "a to z").click();
  await expect.poll(() => tabOrder(page, names)).toEqual(alpha);
  await page.keyboard.press("Escape");
  await expect(tweaks).not.toBeVisible();
  await dragTab(page, names[0], names[1], { hold: true });
  const dragged = [names[0], names[1], names[2]];
  await expect.poll(() => tabOrder(page, names)).toEqual(dragged);

  const reopened = await openTweaks(page);
  await expectSelected(option(field(reopened, "bucket order"), "custom"));
  await page.reload();
  await expect.poll(() => tabOrder(page, names)).toEqual(dragged);
});

async function openTweaks(page: Page) {
  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  return page.getByRole("dialog", { name: "tweaks" });
}
