import { test, expect, type Locator, type Page } from "@playwright/test";
import { authState } from "../helpers/auth";
import { createAndSelectBucket, uniqueName, openSearch, bucketSwitcher } from "../helpers/buckets";
import { openSettings, switchTab, openTweaks, goBack } from "../helpers/settings";

test.use({ storageState: authState("dialogs") });

async function makePageScrollable(page: Page) {
  await page.locator("main").evaluate((main) => {
    const filler = document.createElement("div");
    filler.style.minHeight = "4000px";
    filler.style.flexShrink = "0";
    main.appendChild(filler);
  });
}

async function expectPageStill(page: Page) {
  const scrollTop = () => page.locator("main").evaluate((main) => main.scrollTop);
  const before = await scrollTop();
  const { height } = page.viewportSize() ?? { height: 720 };
  for (const [x, y] of [
    [5, 5],
    [5, height - 5],
  ]) {
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 1500);
  }
  await page.waitForTimeout(200);
  expect(await scrollTop()).toBe(before);
}

async function expectFocusInside(page: Page, dialog: Locator) {
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }
}

async function expectModal(page: Page, dialog: Locator, opener: Locator) {
  await expect(dialog).toBeVisible();
  await expectPageStill(page);
  await expectFocusInside(page, dialog);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
}

const PAGES = ["what's new", "feedback", "join a bucket", "archived", "trash"];

test("tweaks over the list keeps the page behind it still and keeps focus", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.goto("/");
  await makePageScrollable(page);
  const opener = page.getByRole("button", { name: "tweaks", exact: true });
  await expectModal(page, await openTweaks(page), opener);
});

for (const name of PAGES) {
  test(`${name} opens inside tweaks, and back gives focus to its row`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 720 });
    await page.goto("/");
    await makePageScrollable(page);
    const tweaks = await openTweaks(page, name);
    await expectPageStill(page);
    await expect(page.locator("[data-modal-panel]")).toHaveCount(1);
    await expectFocusInside(page, tweaks);

    await goBack(tweaks);
    await expect(tweaks).toHaveAccessibleName("tweaks");
    await expect(tweaks.locator(`[data-page="${name}"]`)).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(tweaks).toHaveAccessibleName(name);
    await page.keyboard.press("Escape");
    await expect(tweaks).toBeHidden();
    await expect(page.getByRole("button", { name: "tweaks", exact: true })).toBeFocused();
  });
}

test("the sign out question closes on escape and leaves tweaks open", async ({ page }) => {
  await page.goto("/");
  const tweaks = await openTweaks(page);
  const signOut = tweaks.getByRole("button", { name: "sign out", exact: true });
  await signOut.click();
  const question = page.getByRole("dialog", { name: "sign out?" });
  await expect(question).toBeVisible();
  await expectFocusInside(page, question);
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  await expect(tweaks).toBeVisible();
  await expect(signOut).toBeFocused();
});

test("escape closes the schema editor first, then bucket settings", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Dialogs"));
  await openSettings(page);
  const settings = page.getByRole("dialog", { name: /^bucket settings / });
  await switchTab(settings, "advanced");
  await settings.getByRole("button", { name: "[ configure schema ]" }).click();

  const schema = page.getByRole("dialog", { name: /^schema / });
  await expect(schema).toBeVisible();
  await expectFocusInside(page, schema);

  await page.keyboard.press("Escape");
  await expect(schema).toBeHidden();
  await expect(settings).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
});

test("search keeps the page behind it still", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Dialogs"));
  const search = await openSearch(page);
  await makePageScrollable(page);
  await expect(search.getByRole("textbox", { name: "search all items" })).toBeFocused();
  await expectModal(page, search, bucketSwitcher(page));
});

test("a click above the search drawer closes it", async ({ page }) => {
  await page.goto("/");
  await createAndSelectBucket(page, uniqueName("Dialogs"));
  const search = await openSearch(page);
  await expect(search.getByRole("textbox", { name: "search all items" })).toBeFocused();
  // Radix lets clicks reach the modal one frame after it appears, too soon for a person to notice
  await expect(page.locator("[data-modal-panel]")).toHaveCSS("pointer-events", "auto");
  await page.mouse.click(5, 5);
  await expect(search).toHaveCount(0);
});
