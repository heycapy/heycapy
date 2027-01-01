import { test, expect, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import {
  activeBucketTitle,
  addItemButton,
  bucketList,
  bucketRow,
  bucketSwitcher,
  closeBuckets,
  createAndSelectBucket,
  itemTick,
  openBucketOnPhone,
  openBuckets,
  openToday,
  uniqueName,
} from "../helpers/buckets";
import { expectSelected, field, option, settingsDialog } from "../helpers/settings";
import { login, uniqueEmail } from "../helpers/login";
import { daysFromNow, enableWebhook, postItem } from "../helpers/webhook";

test.use({ storageState: authState("bucket-list") });

function dots(page: Page) {
  return page.getByRole("button", { name: "bucket settings", exact: true });
}

test("the bar names the open bucket and lists the others, its dots open its settings", async ({
  page,
}) => {
  await page.goto("/");
  const first = uniqueName("List one");
  const second = uniqueName("List two");
  await createAndSelectBucket(page, first);
  await createAndSelectBucket(page, second);

  await expect(bucketSwitcher(page)).toHaveAccessibleName(`${second}, switch bucket`);
  await openBuckets(page);
  await expect(bucketRow(page, second)).toHaveAttribute("aria-current", "page");
  await expect(bucketRow(page, second)).toBeFocused();
  await bucketRow(page, first).click();
  await expect(activeBucketTitle(page)).toHaveText(first);
  await expect(bucketList(page)).toBeHidden();

  await dots(page).click();
  await expect(settingsDialog(page)).toContainText(`bucket settings ${first}`);
  await page.keyboard.press("Escape");
  await expect(settingsDialog(page)).toBeHidden();

  await openToday(page);
  await expect(bucketSwitcher(page)).toHaveAccessibleName("today, switch bucket");
  await expect(dots(page)).toHaveCount(0);

  await openBuckets(page);
  await bucketRow(page, "new bucket").click();
  await expect(page.getByRole("button", { name: /^Blank/ })).toBeVisible();
});

test("the top holds only the menu and the dots", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Top"));
  await expect(dots(page)).toBeVisible();
  const buttons = page.getByRole("banner").getByRole("button");
  await expect(buttons).toHaveCount(2);
  await expect(buttons.first()).toHaveAccessibleName("your menu");
});

test("escape or a click outside closes the list, and the button has focus again", async ({
  page,
}) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Close"));
  await openBuckets(page);
  await closeBuckets(page);
  await expect(bucketSwitcher(page)).toBeFocused();
  await openBuckets(page);
  await activeBucketTitle(page).click();
  await expect(bucketList(page)).toBeHidden();
});

test("open and late items are counted under the name, in the list and for today", async ({
  page,
}) => {
  await page.context().clearCookies();
  await login(page, uniqueEmail("e2e-list-counts"));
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

  const subtitle = page.locator("main h2 + p");
  await expect(subtitle).toHaveText("2 open · 1 late");
  await openBuckets(page);
  await expect(bucketRow(page, bucket)).toHaveAccessibleName(`${bucket}, 2 open, 1 late`);
  await expect(bucketRow(page, quiet)).toHaveAccessibleName(`${quiet}, 0 open`);
  await expect(bucketRow(page, "today")).toHaveAccessibleName("today, 1 open, 1 late");
  await closeBuckets(page);

  await itemTick(page, late).click();
  await expect(subtitle).toHaveText("1 open");
  await openBuckets(page);
  await expect(bucketRow(page, bucket)).toHaveAccessibleName(`${bucket}, 1 open`);
  await bucketRow(page, "today").click();
  await expect(subtitle).toHaveText("0 open");
});

test("the top and the bar stay while a long list scrolls", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Long"));
  const webhook = await enableWebhook(page);
  const last = uniqueName("item 30");
  for (let n = 1; n <= 30; n++) {
    const title = n === 30 ? last : uniqueName(`item ${n}`);
    expect((await postItem(page.request, webhook, { title })).status()).toBe(201);
  }
  await page.setViewportSize({ width: 390, height: 600 });
  await page.reload();

  const row = page.getByRole("button", { name: last });
  await row.scrollIntoViewIfNeeded();
  await expect(row).toBeInViewport();
  for (const control of [dots(page), bucketSwitcher(page), addItemButton(page)]) {
    await expect(control).toBeInViewport({ ratio: 1 });
  }
});

test("a long bucket name leaves room for the add button on a phone", async ({ page }) => {
  await openBucketOnPhone(page, uniqueName("A bucket with quite a long name to fit"));
  const add = await addItemButton(page).boundingBox();
  const name = await bucketSwitcher(page).boundingBox();
  expect(add?.width).toBeGreaterThanOrEqual(112);
  expect((name?.x ?? 0) + (name?.width ?? 0)).toBeLessThan(add?.x ?? 0);
  expect((add?.x ?? 0) + (add?.width ?? 0)).toBeLessThanOrEqual(390 - 8);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true });

  test("the list is a drawer, every row is easy to tap, a tap above it closes it", async ({
    page,
  }) => {
    await openBucketOnPhone(page, uniqueName("Drawer"));
    await bucketSwitcher(page).tap();
    await expect(page.getByRole("dialog", { name: "buckets" })).toBeVisible();
    for (const row of await bucketList(page).getByRole("button").all()) {
      expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    await bucketRow(page, "today").tap();
    await expect(activeBucketTitle(page)).toHaveText("today");

    await bucketSwitcher(page).tap();
    await expect(bucketList(page)).toBeVisible();
    await expect(page.locator("[data-modal-panel]")).toHaveCSS("pointer-events", "auto");
    await page.touchscreen.tap(195, 40);
    await expect(bucketList(page)).toBeHidden();
  });

  test("the menu opens, and tweaks from it", async ({ page }) => {
    await openBucketOnPhone(page, uniqueName("Menu"));
    await page.getByRole("button", { name: "your menu", exact: true }).tap();
    await page.getByRole("button", { name: "tweaks", exact: true }).tap();
    await expect(page.getByRole("dialog", { name: "tweaks" })).toBeVisible();
  });
});

async function expectOrder(page: Page, names: string[]) {
  await openBuckets(page);
  await expect
    .poll(async () => {
      const shown = await bucketList(page).getByRole("button").allInnerTexts();
      return names
        .map((name) => ({ name, at: shown.findIndex((text) => text.includes(name)) }))
        .sort((a, b) => a.at - b.at)
        .map(({ name }) => name);
    })
    .toEqual(names);
  await closeBuckets(page);
}

async function dragRow(page: Page, name: string, onto: string, { hold }: { hold: boolean }) {
  await openBuckets(page);
  const from = await bucketRow(page, name).boundingBox();
  const to = await bucketRow(page, onto).boundingBox();
  if (!from || !to) throw new Error("row not on screen");
  await page.mouse.move(from.x + 60, from.y + from.height / 2);
  await page.mouse.down();
  const lifted = page.locator("[data-lifted]");
  if (hold) {
    await page.waitForTimeout(500);
    await expect(lifted).toHaveCount(1);
  }
  await page.mouse.move(to.x + 60, to.y + 4, { steps: 12 });
  if (!hold) await expect(lifted).toHaveCount(0);
  await page.mouse.up();
  await expect(lifted).toHaveCount(0);
}

test("a row held for a moment drags to a new place, kept after a reload", async ({ page }) => {
  await page.context().clearCookies();
  await login(page, uniqueEmail("e2e-list-order"));
  const names = [uniqueName("Order a"), uniqueName("Order b"), uniqueName("Order c")];
  for (const name of names) await createAndSelectBucket(page, name);
  await createAndSelectBucket(page, uniqueName("Open"));
  const open = await activeBucketTitle(page).innerText();
  await expectOrder(page, names);

  await dragRow(page, names[2], names[0], { hold: false });
  await closeBuckets(page);
  await expectOrder(page, names);

  const saved = page.waitForResponse(
    (r) => r.request().method() === "POST" && (r.request().postData() ?? "").startsWith("[[")
  );
  await dragRow(page, names[2], names[0], { hold: true });
  await saved;
  // Letting go of a row that moved doesn't open it
  await expect(bucketList(page)).toBeVisible();
  await expect(activeBucketTitle(page)).toHaveText(open);
  const moved = [names[2], names[0], names[1]];
  await bucketRow(page, names[2]).focus();
  await page.keyboard.press("Enter");
  await expect(activeBucketTitle(page)).toHaveText(names[2]);
  await expectOrder(page, moved);

  await page.reload();
  await expectOrder(page, moved);
});

test("bucket order sorts the list a to z or oldest first, and dragging switches back to custom", async ({
  page,
}) => {
  await page.context().clearCookies();
  await login(page, uniqueEmail("e2e-list-sort"));
  const stamp = Date.now();
  const names = [`${stamp} Cc`, `${stamp} Aa`, `${stamp} Bb`];
  for (const name of names) await createAndSelectBucket(page, name);
  await expectOrder(page, names);

  const sortBy = async (choice: string) => {
    const order = field(await openTweaks(page), "bucket order");
    await option(order, choice).click();
    await expectSelected(option(order, choice));
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "tweaks" })).toBeHidden();
  };
  const alpha = [names[1], names[2], names[0]];
  await sortBy("a to z");
  await expectOrder(page, alpha);
  await page.reload();
  await expectOrder(page, alpha);
  await sortBy("oldest first");
  await expectOrder(page, names);

  await sortBy("a to z");
  await expectOrder(page, alpha);
  await dragRow(page, names[0], names[1], { hold: true });
  const dragged = [names[0], names[1], names[2]];
  await expectOrder(page, dragged);
  const reopened = await openTweaks(page);
  await expectSelected(option(field(reopened, "bucket order"), "custom"));
  await page.reload();
  await expectOrder(page, dragged);
});

async function openTweaks(page: Page) {
  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  return page.getByRole("dialog", { name: "tweaks" });
}
