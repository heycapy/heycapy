import { test, expect } from "@playwright/test";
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
  const menuIcon = page.getByRole("button", { name: "your menu" }).locator("svg");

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
  const menu = page.getByRole("button", { name: "your menu" });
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
  const menuIcon = page.getByRole("button", { name: "your menu" }).locator("svg");

  setLook("original");
  await page.goto("/");
  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  const tweaks = page.getByRole("dialog", { name: "tweaks" });

  await tweaks.getByRole("button", { name: "modern", exact: true }).click();
  await expect(html).toHaveAttribute("data-look", "modern");
  await expect(menuIcon).toHaveAttribute("width", String(ICON_SETS.line.size));
  await expect(tweaks.getByRole("button", { name: "modern", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await page.reload();
  await expect(html).toHaveAttribute("data-look", "modern");

  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  await tweaks.getByRole("button", { name: "original", exact: true }).click();
  await expect(html).toHaveAttribute("data-look", "original");
  await expect(menuIcon).toHaveAttribute("width", String(ICON_SETS.pixel.size));
});

test("themes are picked from a dark and a light tab", async ({ page }) => {
  setLook("original");
  await page.goto("/");
  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  const tweaks = page.getByRole("dialog", { name: "tweaks" });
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

    await page.getByRole("button", { name: "your menu", exact: true }).click();
    await page.getByRole("button", { name: "tweaks", exact: true }).click();
    const tweaks = page.getByRole("dialog", { name: "tweaks" });
    await tweaks.getByRole("button", { name: "grid", exact: true }).click();
    await expect(page.locator("[data-paper=grid]")).toBeVisible();
    await page.reload();

    const rows = page.locator("[data-item-list] [data-paper-row]");
    await expect(rows).toHaveCount(2);
    const paper = await rows.evaluateAll((all) =>
      all.map((row) => {
        const { height, bottom } = row.getBoundingClientRect();
        const { backgroundImage, backgroundSize } = getComputedStyle(row);
        const next = row.closest("[data-paper]")?.querySelector("[aria-hidden][data-paper-row]");
        return {
          squares: Number((height / parseFloat(backgroundSize)).toFixed(3)),
          drawn: backgroundImage !== "none",
          gap: Math.round((next?.getBoundingClientRect().top ?? NaN) - bottom),
        };
      })
    );
    expect(paper.map(({ squares }) => squares)).toEqual([2, 3]);
    expect(paper.every(({ drawn }) => drawn)).toBe(true);
    expect(paper[1]?.gap).toBe(0);

    await page.getByRole("button", { name: "your menu", exact: true }).click();
    await page.getByRole("button", { name: "tweaks", exact: true }).click();
    await tweaks.getByRole("button", { name: "none", exact: true }).click();
    await expect(page.locator("[data-paper=none]")).toBeVisible();
    expect((await itemRow(page, first).boundingBox())?.height).toBe(plain?.height);
  });
}

test("someone with a removed theme gets gruvbox dark", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "melange"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "gruvbox-dark-2");
});

test("a docked panel stands flat against the edge of the window, for either hand", async ({
  page,
}) => {
  const openTweaks = async () => {
    await page.getByRole("button", { name: "your menu", exact: true }).click();
    await page.getByRole("button", { name: "tweaks", exact: true }).click();
    const tweaks = page.getByRole("dialog", { name: "tweaks" });
    await expect(tweaks).toBeVisible();
    return tweaks;
  };

  setLook("original");
  setHand("right");
  await page.goto("/");
  await createBucket(page, uniqueName("look"));
  const edges = async (panel: Awaited<ReturnType<typeof openTweaks>>) => {
    const box = await panel.boundingBox();
    return [box?.x, box?.y, (box?.x ?? 0) + (box?.width ?? 0), box?.height];
  };
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const rightHanded = await openTweaks();
  await expect.poll(() => edges(rightHanded)).toEqual([width - 384, 0, width, height]);

  setHand("left");
  await page.reload();
  const leftHanded = await openTweaks();
  await expect.poll(() => edges(leftHanded)).toEqual([0, 0, 384, height]);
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
