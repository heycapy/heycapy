import { test, expect, type Locator } from "@playwright/test";
import Database from "better-sqlite3";
import { authState, specUserEmail } from "../helpers/auth";
import {
  addItem,
  createBucket,
  itemRow,
  newItemForm,
  openDetail,
  uniqueName,
} from "../helpers/buckets";
import { E2E_DATABASE_FILE } from "../helpers/env";
import { ICON_SETS } from "@/components/ui/icon-sets";
import { openTweaks, tweaksPanel, openSettings } from "../helpers/settings";

test.use({ storageState: authState("look") });
test.describe.configure({ mode: "serial" });

function setSetting(column: "look" | "hand", value: string) {
  const db = new Database(E2E_DATABASE_FILE);
  db.prepare(
    `update user_settings set ${column} = ? where user_id = (select id from users where email = ?)`
  ).run(value, specUserEmail("look"));
  db.close();
}

const setLook = (look: string) => setSetting("look", look);
const setHand = (hand: string) => setSetting("hand", hand);

test.afterAll(() => {
  setLook("original");
  setHand("right");
});

test("the page carries the look saved on the account, icons included", async ({ page }) => {
  const menuIcon = page.getByRole("button", { name: "tweaks" }).locator("svg");

  setLook("original");
  await page.goto("/");
  await createBucket(page, uniqueName("look"));
  await expect(page.locator("html")).toHaveAttribute("data-look", "original");
  await expect(menuIcon).toHaveAttribute("width", String(ICON_SETS.pixel.size));

  setLook("modern");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-look", "modern");
  await expect(menuIcon).toHaveAttribute("width", String(ICON_SETS.line.size));
});

test("keyboard focus shows the look's ring", async ({ page }) => {
  const menu = page.getByRole("button", { name: "tweaks" });
  const outline = () =>
    menu.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.outlineStyle, style.outlineWidth];
    });

  setLook("original");
  await page.goto("/");
  await menu.focus();
  expect(await outline()).toEqual(["auto", "1px"]);

  setLook("modern");
  await page.reload();
  await menu.focus();
  expect(await outline()).toEqual(["solid", "2px"]);
});

test("the look is picked in tweaks and stays picked", async ({ page }) => {
  const html = page.locator("html");
  const menuIcon = page.getByRole("button", { name: "tweaks" }).locator("svg");

  setLook("original");
  await page.goto("/");
  await openTweaks(page, "look");
  const tweaks = tweaksPanel(page);

  await tweaks.getByRole("button", { name: "modern", exact: true }).click();
  await expect(html).toHaveAttribute("data-look", "modern");
  await expect(menuIcon).toHaveAttribute("width", String(ICON_SETS.line.size));
  await expect(tweaks.getByRole("button", { name: "modern", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await page.reload();
  await expect(html).toHaveAttribute("data-look", "modern");

  await openTweaks(page, "look");
  await tweaks.getByRole("button", { name: "original", exact: true }).click();
  await expect(html).toHaveAttribute("data-look", "original");
  await expect(menuIcon).toHaveAttribute("width", String(ICON_SETS.pixel.size));
});

test("themes are picked from a dark and a light tab", async ({ page }) => {
  setLook("original");
  await page.goto("/");
  await openTweaks(page, "look");
  const tweaks = tweaksPanel(page);
  const themes = tweaks.getByRole("group", { name: "theme" });
  const theme = (name: string) => themes.getByRole("button", { name, exact: true });
  await expect(theme("gruvbox dark")).toHaveAttribute("aria-pressed", "true");
  await expect(theme("nord light")).toHaveCount(0);

  await tweaks.getByRole("button", { name: "light", exact: true }).click();
  await expect(theme("nord")).toHaveCount(0);
  await expect(themes.locator("[aria-pressed=true]")).toHaveCount(0);
  await theme("nord light").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "nord-light");
  await expect(theme("nord light")).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "nord-light");
});

for (const look of ["original", "modern"]) {
  test(`a grid behind the list lines up with every row in the ${look} look`, async ({ page }) => {
    // The helper finds the button by its name in the original look
    setLook("original");
    await page.goto("/");
    await createBucket(page, uniqueName("paper"));
    setLook(look);
    await page.reload();
    const first = uniqueName("milk");
    const second = uniqueName("rent");
    await addItem(page, first);
    await page.getByRole("button", { name: "add item", exact: true }).click();
    const form = newItemForm(page);
    await form.locator("textarea").first().fill(second);
    await openDetail(form, "date");
    await page.getByRole("button", { name: "21", exact: true }).click();
    await form.getByRole("button", { name: "add", exact: true }).click();
    await expect(itemRow(page, second)).toBeVisible();
    const plain = await itemRow(page, first).boundingBox();

    await openTweaks(page, "look");
    const tweaks = tweaksPanel(page);
    await tweaks.getByRole("button", { name: "grid", exact: true }).click();
    await expect(page.locator("main [data-paper=grid]").first()).toBeVisible();
    await page.reload();

    const rows = page.locator("[data-item-list] [data-paper-row]");
    await expect(rows).toHaveCount(2);
    const paper = await rows.evaluateAll((all) =>
      all.map((row) => {
        const { height } = row.getBoundingClientRect();
        const { backgroundImage, backgroundSize } = getComputedStyle(row);
        return {
          squares: Number((height / parseFloat(backgroundSize)).toFixed(3)),
          drawn: backgroundImage !== "none",
        };
      })
    );
    expect(paper.map(({ squares }) => squares)).toEqual([2, 3]);
    expect(paper.every(({ drawn }) => drawn)).toBe(true);
    const sheet = await page
      .locator("main [data-paper=grid]")
      .first()
      .evaluate((area) => ({
        drawn: getComputedStyle(area).backgroundImage !== "none",
        fullWidth: area.getBoundingClientRect().width === window.innerWidth,
      }));
    expect(sheet).toEqual({ drawn: true, fullWidth: true });
    const bar = page.getByTestId("add-box").locator("..");
    await expect(bar).not.toHaveCSS("background-image", "none");

    await openTweaks(page, "look");
    await tweaks.getByRole("button", { name: "none", exact: true }).click();
    await expect(page.locator("main [data-paper=none]").first()).toBeVisible();
    expect((await itemRow(page, first).boundingBox())?.height).toBe(plain?.height);
  });
}

test("the background's strength follows the slider over the whole page and stays", async ({
  page,
}) => {
  setLook("original");
  await page.goto("/");
  await createBucket(page, uniqueName("strength"));
  await addItem(page, uniqueName("milk"));

  await openTweaks(page, "look");
  const tweaks = tweaksPanel(page);
  const slider = tweaks.getByRole("slider", { name: "strength" });
  await tweaks.getByRole("button", { name: "none", exact: true }).click();
  await expect(slider).toHaveCount(0);
  await tweaks.getByRole("button", { name: "grid", exact: true }).click();
  await expect(slider).toHaveValue("100");

  const drawn = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((each) => getComputedStyle(each).backgroundImage);
  const parts = ["main [data-paper=grid]", "[data-item-list] [data-paper-row]"];
  const full = await Promise.all(parts.map(drawn));

  const box = await slider.boundingBox();
  if (!box) throw new Error("no slider");
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  // the page changes while the slider is still held
  await expect.poll(() => drawn(parts[0])).not.toBe(full[0]);
  await page.mouse.up();
  await slider.press("ArrowLeft");
  const chosen = await slider.inputValue();
  expect(Number(chosen)).toBeLessThan(60);
  for (const [index, part] of parts.entries()) expect(await drawn(part)).not.toBe(full[index]);

  await expect
    .poll(() => {
      const db = new Database(E2E_DATABASE_FILE);
      const row = db
        .prepare(
          "select paper_strength as strength from user_settings where user_id = (select id from users where email = ?)"
        )
        .get(specUserEmail("look")) as { strength: number };
      db.close();
      return String(row.strength);
    })
    .toBe(chosen);
  await page.reload();
  await openTweaks(page, "look");
  await expect(slider).toHaveValue(chosen);
});

test("someone with a removed theme gets gruvbox dark", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "melange"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "gruvbox-dark-2");
});

test("tweaks stands flat on the left and the other panels on the side of your hand", async ({
  page,
}) => {
  const edges = async (panel: Locator) => {
    const box = await panel.boundingBox();
    return [box?.x, box?.y, (box?.x ?? 0) + (box?.width ?? 0), box?.height];
  };
  setLook("original");
  setHand("right");
  await page.goto("/");
  await createBucket(page, uniqueName("look"));
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };

  for (const hand of ["right", "left"]) {
    setHand(hand);
    await page.reload();
    const tweaks = await openTweaks(page);
    await expect.poll(() => edges(tweaks)).toEqual([0, 0, 336, height]);
    const settings = await openSettings(page);
    await expect(tweaks).toBeHidden();
    await expect
      .poll(() => edges(settings))
      .toEqual(hand === "right" ? [width - 384, 0, width, height] : [0, 0, 384, height]);
  }
});

test("pages before login keep the original look under any account look", async ({ page }) => {
  setLook("modern");
  await page.goto("/join/NOTACODE");
  await expect(page.locator("html")).toHaveAttribute("data-look", "modern");

  const wrapper = page.locator("[data-look='original']");
  await expect(wrapper).toBeVisible();
  const kept = await wrapper.evaluate((el) => {
    document.documentElement.style.setProperty("--panel-radius", "9px");
    return getComputedStyle(el).getPropertyValue("--panel-radius");
  });
  expect(kept).toBe("0px");
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the page has the original look", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("html")).toHaveAttribute("data-look", "original");
  });
});
