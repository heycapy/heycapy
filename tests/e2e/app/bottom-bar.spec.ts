import { test, expect, type Locator, type Page } from "@playwright/test";
import {
  addItemButton,
  bucketSwitcher,
  createAndSelectBucket,
  newItemForm,
  openToday,
  uniqueName,
} from "../helpers/buckets";
import { login, uniqueEmail } from "../helpers/login";
import { expectSelected, field, openTweaks, option, optionGroup } from "../helpers/settings";

const PHONE = { width: 390, height: 844 };
const WIDE = { width: 1280, height: 800 };

async function start(page: Page): Promise<string> {
  await login(page, uniqueEmail("e2e-bottom-bar"));
  const name = uniqueName("Bar");
  await createAndSelectBucket(page, name);
  return name;
}

async function pick(page: Page, change: (tweaks: Locator) => Promise<void>) {
  const tweaks = await openTweaks(page, "bottom bar");
  await change(tweaks);
  await page.keyboard.press("Escape");
  await expect(tweaks).toBeHidden();
}

const choose = (tweaks: Locator, label: string, value: string) =>
  option(field(tweaks, label), value).click();
const turn = (tweaks: Locator, label: string, value: "on" | "off") =>
  option(optionGroup(tweaks, label), value).click();

function bar(page: Page) {
  return page.getByTestId("add-box");
}

async function expectInside(page: Page) {
  const width = page.viewportSize()?.width ?? 0;
  const spans: { from: number; to: number }[] = [];
  for (const button of await bar(page).getByRole("button").all()) {
    const box = await button.boundingBox();
    if (!box) continue;
    expect(box.x).toBeGreaterThanOrEqual(8);
    expect(box.x + box.width).toBeLessThanOrEqual(width - 8);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await button.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    spans.push({ from: box.x, to: box.x + box.width });
  }
  spans.sort((a, b) => a.from - b.from);
  spans.slice(1).forEach((span, i) => expect(span.from).toBeGreaterThanOrEqual(spans[i].to));
}

test("the bucket and add item change their size at once, and stay that way", async ({ page }) => {
  const name = await start(page);
  await page.setViewportSize(PHONE);
  const widthOf = async (button: Locator) => (await button.boundingBox())?.width ?? 0;
  await expect(bucketSwitcher(page)).toHaveText(name);
  await expect(addItemButton(page)).toHaveText("add item");

  await pick(page, async (tweaks) => {
    await choose(tweaks, "bucket", "icon");
    await expect(tweaks.getByTestId("bar-preview")).not.toContainText("reminders");
    await choose(tweaks, "add item", "small");
    await expect(tweaks.getByTestId("bar-preview")).not.toContainText("add item");
    await expectSelected(option(field(tweaks, "add item"), "small"));
  });
  for (let round = 0; round < 2; round++) {
    await expect(bucketSwitcher(page)).toHaveText("");
    await expect(bucketSwitcher(page)).toHaveAccessibleName(`${name}, switch bucket`);
    await expect(addItemButton(page)).toHaveText("");
    expect(await widthOf(addItemButton(page))).toBeLessThanOrEqual(56);
    await expectInside(page);
    const add = await addItemButton(page).boundingBox();
    expect((add?.x ?? 0) + (add?.width ?? 0)).toBeGreaterThan(PHONE.width - 20);
    await page.reload();
  }

  await pick(page, (tweaks) => choose(tweaks, "bucket", "wide"));
  await expect(bucketSwitcher(page)).toHaveText(name);
  await expect.poll(() => widthOf(bucketSwitcher(page))).toBeGreaterThan(250);
  await expectInside(page);
  await addItemButton(page).click();
  await expect(newItemForm(page)).toBeVisible();
});

test("search comes into the bar when turned on, capy leaves it everywhere when turned off", async ({
  page,
}) => {
  await start(page);
  const search = bar(page).getByRole("button", { name: "search", exact: true });
  const capy = bar(page).getByRole("button", { name: "chat with capy" });
  await expect(capy).toBeVisible();
  await expect(search).toBeHidden();

  await page.setViewportSize(PHONE);
  await expect(capy).toBeVisible();
  await pick(page, (tweaks) => turn(tweaks, "search in the bar", "on"));
  await expect(capy).toBeVisible();
  await expectInside(page);
  await openToday(page);
  await expectInside(page);
  for (const hand of ["right", "left"]) {
    await page.evaluate((to) => (document.documentElement.dataset.hand = to), hand);
    await bar(page)
      .getByRole("button", { name: /^add to / })
      .click();
    const menu = page.getByRole("group", { name: "add to bucket" });
    const box = await menu.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(PHONE.width);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  }

  await search.click();
  await expect(page.getByRole("dialog", { name: "search" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(search).toBeFocused();

  await page.reload();
  await expect(search).toBeVisible();
  await pick(page, (tweaks) => turn(tweaks, "capy in the bar", "off"));
  await expect(capy).toBeHidden();
  await page.setViewportSize(WIDE);
  await expect(capy).toBeHidden();
  await pick(page, (tweaks) => turn(tweaks, "capy in the bar", "on"));
  await expect(capy).toBeVisible();
});
