import { test, expect, type Locator, type Page } from "@playwright/test";
import Database from "better-sqlite3";
import { E2E_DATABASE_FILE } from "../helpers/env";
import { login, uniqueEmail } from "../helpers/login";
import { activeBucketTitle, addItem, newItemForm } from "../helpers/buckets";
import { NOTIFY_MS } from "@/components/ui/constants";
import { E2E_STARTER_EMAIL_PREFIX, GUIDE_TASKS } from "@/lib/guide/constants";
import { FIRST_RUN_STEPS, FIRST_RUN_THEME_IDS } from "@/components/layout/settings-constants";

const TOTAL: number = GUIDE_TASKS.length;

// The test browsers have no push service: in WebKit asking for the subscription freezes the whole
// page, in Firefox it never answers. A real browser answers, so the lookup says "none" here
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if ("PushManager" in window)
      PushManager.prototype.getSubscription = () => Promise.resolve(null);
  });
});

function yourMenu(page: Page) {
  return page.getByRole("button", { name: "your menu", exact: true });
}

function guideItem(page: Page, done = /\d+/, total = TOTAL) {
  return page
    .getByRole("button", { name: new RegExp(`^getting started ${done.source}/${total}$`) })
    .and(page.locator("button:not(header button)"));
}

async function openGuide(page: Page, total = TOTAL) {
  await yourMenu(page).click();
  await guideItem(page, /\d+/, total).click();
}

async function expectGuideDone(page: Page, done: number) {
  await yourMenu(page).click();
  await expect(guideItem(page, new RegExp(String(done)))).toBeVisible();
  await page.mouse.click(1, 400);
  await expect(guideItem(page)).toBeHidden();
}

function guidePanel(page: Page) {
  return page.getByRole("dialog", { name: "getting started" });
}

function lookPicker(page: Page) {
  return page.getByRole("dialog", { name: "set up heycapy" });
}

// The original look brackets a button's name, the modern one does not
function action(dialog: Locator, name: string) {
  return dialog.getByRole("button", { name: new RegExp(`^(\\[ )?${name}( \\])?$`) });
}

async function expectStep(dialog: Locator, step: number) {
  await expect(dialog.getByRole("progressbar")).toHaveAttribute(
    "aria-valuetext",
    `step ${step} of ${FIRST_RUN_STEPS.length}`
  );
}

// Skipping the last step lands on the all set screen, "start" is what closes it
async function skipAndStart(dialog: Locator) {
  await action(dialog, "skip for now").click();
  await expect(dialog).toContainText("you're all set");
  await action(dialog, "start").click();
  await expect(dialog).toBeHidden();
}

function task(page: Page, title: string) {
  return guidePanel(page).getByRole("listitem", { name: title });
}

// Parallel tests can start in the same millisecond, the test's own id keeps their accounts apart
async function newAccount(page: Page): Promise<string> {
  const { testId, repeatEachIndex } = test.info();
  const email = uniqueEmail(`${E2E_STARTER_EMAIL_PREFIX}-${testId}-${repeatEachIndex}`);
  await login(page, email);
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(lookPicker(page)).toBeVisible();
  return email;
}

// The close button is bracketed in the original look and an icon in the modern one
function closeButton(dialog: Locator) {
  return dialog.getByRole("button", { name: /^(\[ x \]|close)$/ });
}

// New accounts start modern, and most guide tests read the original look's bracketed buttons
async function signUp(page: Page): Promise<string> {
  const email = await newAccount(page);
  await closeButton(lookPicker(page)).click();
  await expect(lookPicker(page)).toBeHidden();
  await expect.poll(() => userFlag(email, "look_picked")).toBe(true);
  setLook(email, "original");
  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(page.locator("html")).toHaveAttribute("data-look", "original");
  return email;
}

function userFlag(email: string, column: "guide_seen" | "look_picked"): boolean {
  const db = new Database(E2E_DATABASE_FILE);
  const row = db.prepare(`select ${column} as flag from users where email = ?`).get(email) as
    { flag: number } | undefined;
  db.close();
  return row?.flag === 1;
}

function setLook(email: string, look: "original" | "modern") {
  const db = new Database(E2E_DATABASE_FILE);
  db.prepare(
    "update user_settings set look = ? where user_id = (select id from users where email = ?)"
  ).run(look, email);
  db.close();
}

// A real push service isn't there in tests, so a device is added to the account directly
function addPushDevice(email: string) {
  const db = new Database(E2E_DATABASE_FILE);
  db.prepare(
    `insert into push_subscriptions (user_id, endpoint, p256dh, auth, device_name)
     select id, ?, 'e2e-key', 'e2e-auth', 'Chrome on Linux' from users where email = ?`
  ).run(`https://push.example.test/${email}`, email);
  db.close();
}

function resetLookPicked(email: string) {
  const db = new Database(E2E_DATABASE_FILE);
  db.prepare("update users set look_picked = 0 where email = ?").run(email);
  db.close();
}

test("on a wide screen the guide waits behind its header button, and stays shut after a reload", async ({
  page,
}) => {
  const email = await newAccount(page);
  await closeButton(lookPicker(page)).click();
  await expect(lookPicker(page)).toBeHidden();
  await expect(guidePanel(page)).toBeHidden();
  // marked seen even though it never opened, so a phone later doesn't open it either
  await expect.poll(() => userFlag(email, "guide_seen")).toBe(true);
  await expect(
    page.getByRole("banner").getByRole("button", { name: /^getting started / })
  ).toBeVisible();

  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(guidePanel(page)).toBeHidden();
  await openGuide(page);
  await expect(guidePanel(page)).toBeVisible();
});

test("set up on the no-channel banner opens notifications with push showing, not email", async ({
  page,
}) => {
  await signUp(page);
  await page
    .getByRole("alert")
    .filter({ hasText: "no notification channel works" })
    .getByRole("button", { name: /set up/ })
    .click();

  const tweaks = page.getByRole("dialog", { name: "tweaks" });
  await expect(tweaks.getByRole("button", { name: "notifications", exact: true })).toHaveAttribute(
    "aria-current",
    "true"
  );
  await expect(tweaks.getByRole("button", { name: "push", exact: true })).toHaveAttribute(
    "aria-current",
    "true"
  );
  await expect(tweaks.getByRole("button", { name: "email", exact: true })).not.toHaveAttribute(
    "aria-current",
    "true"
  );
  await closeButton(tweaks).click();
  await expect(tweaks).toBeHidden();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the guide opens by itself on the first visit only", async ({ page }) => {
    const email = await newAccount(page);
    await closeButton(lookPicker(page)).click();
    await expect(guidePanel(page)).toBeVisible();
    // marked seen without waiting, a reload before it lands would rightly open the guide again
    await expect.poll(() => userFlag(email, "guide_seen")).toBe(true);

    await page.reload();
    await expect(activeBucketTitle(page)).toHaveText("reminders");
    await expect(guidePanel(page)).toBeHidden();
  });
});

test.describe("on a phone, the guide's list", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("draws each task's state as a checkbox and keeps the hint buttons small", async ({
    page,
  }) => {
    await newAccount(page);
    await closeButton(lookPicker(page)).click();
    const first = task(page, "add a reminder");
    await expect(first.locator("[role=checkbox], svg").first()).toBeVisible();
    await expect(first).not.toContainText("·");
    const box = await first.getByRole("button", { name: "hint", exact: true }).boundingBox();
    expect(box?.height).toBeLessThanOrEqual(30);
  });

  test("keeps a gap between one hint button and the next", async ({ page }) => {
    await newAccount(page);
    await closeButton(lookPicker(page)).click();
    const hints = guidePanel(page).getByRole("button", { name: "hint", exact: true });
    await expect(hints.first()).toBeVisible();

    const boxes = await hints.evaluateAll((els) =>
      els.map((el) => {
        const { top, bottom } = el.getBoundingClientRect();
        return { top, bottom };
      })
    );
    expect(boxes.length).toBeGreaterThan(5);
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].top - boxes[i - 1].bottom).toBeGreaterThanOrEqual(4);
    }
  });
});

test("a new account starts on reminders, and a done task ticks and pays", async ({ page }) => {
  await signUp(page);
  await expectGuideDone(page, 0);

  await addItem(page, "pay rent");
  await expect(page.getByText("add a reminder · +2 capy credits")).toBeVisible();
  await expectGuideDone(page, 1);

  await openGuide(page);
  await expect(guidePanel(page).getByText(`1 of ${TOTAL} done`)).toBeVisible();
  await expect(guidePanel(page).getByLabel("credits earned")).toHaveText(
    `2 / ${GUIDE_TASKS.reduce((sum, t) => sum + t.credits, 0)} credits`
  );
  const added = task(page, "add a reminder");
  await expect(added).toHaveAttribute("data-done", "true");
  await expect(added.getByRole("button", { name: "[ hint ]" })).toBeVisible();
  await expect(added).toContainText("+2");
  await expect(task(page, "invite someone to a bucket")).toContainText("+4");
  await expect(task(page, "send a test email from your own email account")).toContainText("+5");
});

test("the guide's header button can go, the guide stays in the menu", async ({ page }) => {
  await signUp(page);
  const inHeader = page.getByRole("banner").getByRole("button", { name: /^getting started / });
  await expect(inHeader).toBeVisible();

  await openGuide(page);
  // hideGuideAction(true): the dot hides before it's saved, and a reload would drop the save
  const saved = page.waitForResponse(
    (r) => r.request().headers()["next-action"] !== undefined && r.request().postData() === "[true]"
  );
  await guidePanel(page).getByRole("button", { name: "[ hide from header ]" }).click();
  await saved;
  await guidePanel(page).getByRole("button", { name: "[ x ]" }).click();
  await expect(inHeader).toHaveCount(0);

  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(inHeader).toHaveCount(0);
  await openGuide(page);
  await guidePanel(page).getByRole("button", { name: "[ show in header ]" }).click();
  await guidePanel(page).getByRole("button", { name: "[ x ]" }).click();
  await expect(inHeader).toBeVisible();
});

test("a hint takes you to the place the task is done", async ({ page }) => {
  await signUp(page);

  await openGuide(page);
  await task(page, "pick a theme and look").getByRole("button", { name: "[ hint ]" }).click();
  await expect(guidePanel(page)).toBeHidden();
  const tweaks = page.getByRole("dialog", { name: "tweaks" });
  await expect(tweaks).toBeVisible();
  await expect(tweaks.getByRole("button", { name: "appearance", exact: true })).toHaveAttribute(
    "aria-current",
    "true"
  );
  await expect(page.getByText("pick any theme or look you like")).toBeVisible();
  await tweaks.getByRole("button", { name: "[ x ]" }).click();

  await openGuide(page);
  await task(page, "invite someone to a bucket").getByRole("button", { name: "[ hint ]" }).click();
  await expect(page.getByRole("button", { name: "[ create invite ]" })).toBeVisible();
  // While the guide is still closing it holds Escape until settings has set itself up, which a
  // person can't beat but a test can
  await expect(guidePanel(page)).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "[ create invite ]" })).toBeHidden();

  await page.getByRole("button", { name: "today", exact: true }).click();
  await openGuide(page);
  await task(page, "add a reminder").getByRole("button", { name: "[ hint ]" }).click();
  await expect(guidePanel(page)).toBeHidden();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(newItemForm(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(newItemForm(page)).toBeHidden();

  await openGuide(page);
  await task(page, "make a reminder repeat").getByRole("button", { name: "[ hint ]" }).click();
  await expect(newItemForm(page)).toBeVisible();
});

test("a hint toast stays until closed, and the next hint replaces it", async ({ page }) => {
  await signUp(page);

  await openGuide(page);
  await task(page, "pick a theme and look").getByRole("button", { name: "[ hint ]" }).click();
  const first = page.getByText("pick any theme or look you like");
  await expect(first).toBeVisible();
  await page.waitForTimeout(NOTIFY_MS.info + 1500);
  await expect(first).toBeVisible();

  await page.getByRole("dialog", { name: "tweaks" }).getByRole("button", { name: "[ x ]" }).click();
  await openGuide(page);
  await task(page, "add a reminder").getByRole("button", { name: "[ hint ]" }).click();
  await expect(first).toBeHidden();
  const second = page
    .getByRole("status")
    .filter({ has: page.getByRole("button", { name: "dismiss" }) });
  await expect(second).toHaveCount(1);
  await second.getByRole("button", { name: "dismiss" }).click();
  await expect(second).toBeHidden();
});

test("picking a theme ticks its task, the theme saves itself", async ({ page }) => {
  await signUp(page);

  await openGuide(page);
  await task(page, "pick a theme and look").getByRole("button", { name: "[ hint ]" }).click();
  const tweaks = page.getByRole("dialog", { name: "tweaks" });
  await tweaks.getByRole("button", { name: "nord", exact: true }).click();

  await expect(page.getByText(/^pick a theme and look · \+\d+ capy credits$/)).toBeVisible();
  await tweaks.getByRole("button", { name: "[ x ]" }).click();
  await expectGuideDone(page, 2);
});

test("opening tweaks and the shortcuts list tick their tasks and pay nothing", async ({ page }) => {
  await signUp(page);
  // The app's default prefix follows the browser's user agent, and Playwright's Safari device claims to be a Mac
  const isMac = await page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.userAgent));
  const prefix = isMac ? "Meta+;" : "Control+;";
  await page.keyboard.press(prefix);
  await page.keyboard.press(",");
  await expect(page.getByText("done: open tweaks")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.keyboard.press(prefix);
  await page.keyboard.press("?");
  await expect(page.getByText("done: see the keyboard shortcuts")).toBeVisible();
  await page.keyboard.press("Escape");

  await openGuide(page);
  await expect(task(page, "open tweaks")).toHaveAttribute("data-done", "true");
  await expect(task(page, "see the keyboard shortcuts")).toHaveAttribute("data-done", "true");
  await expect(task(page, "open tweaks")).not.toContainText("+");
  await expect(guidePanel(page).getByLabel("credits earned")).toHaveText(/^0 \/ 48 credits$/);
});

test.describe("on a touchscreen without a keyboard", () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 851 } });

  test("the shortcuts task isn't listed", async ({ page }) => {
    await signUp(page);
    await openGuide(page, TOTAL - 1);
    await expect(task(page, "open tweaks")).toBeVisible();
    await expect(task(page, "see the keyboard shortcuts")).toHaveCount(0);
  });
});

test("a new account starts on the modern look, picks a look before anything else, and the pick pays its task", async ({
  page,
}) => {
  const email = await newAccount(page);
  const picker = lookPicker(page);
  await expect(guidePanel(page)).toBeHidden();
  await expectStep(picker, 1);
  await expect(page.locator("html")).toHaveAttribute("data-look", "modern");
  await expect(picker.getByRole("button", { name: "modern", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(picker.getByRole("button", { name: "modern", exact: true })).toContainText(
    "default"
  );

  await picker.getByRole("button", { name: "original", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-look", "original");
  await expect(picker.getByRole("button", { name: "original", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(page.getByText(/^pick a theme and look · \+\d+ capy credits$/)).toBeVisible();

  await action(picker, "next").click();
  await expectStep(picker, 2);
  await action(picker, "next").click();
  await expectStep(picker, 3);
  await action(picker, "next").click();
  await expectStep(picker, 4);
  await skipAndStart(picker);
  await expect.poll(() => userFlag(email, "look_picked")).toBe(true);

  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(page.locator("html")).toHaveAttribute("data-look", "original");
  await expect(picker).toBeHidden();
});

test("the second step picks a theme, and it stays after a reload", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);

  await action(picker, "next").click();
  await picker.getByRole("button", { name: "nord", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "nord");
  await expect(picker.getByRole("button", { name: "nord", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await action(picker, "next").click();
  await action(picker, "next").click();
  await skipAndStart(picker);

  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "nord");
});

test("keep default on every step keeps the look, theme and hand and lets them in without a pick", async ({
  page,
}) => {
  const email = await newAccount(page);
  const picker = lookPicker(page);
  const theme = await page.locator("html").getAttribute("data-theme");

  await action(picker, "keep default").click();
  await expectStep(picker, 2);
  await action(picker, "keep default").click();
  await expectStep(picker, 3);
  await action(picker, "keep default").click();
  await expectStep(picker, 4);
  await skipAndStart(picker);

  await expect(page.locator("html")).toHaveAttribute("data-theme", theme ?? "");
  await expect(page.locator("html")).toHaveAttribute("data-look", "modern");
  await expect.poll(() => userFlag(email, "look_picked")).toBe(true);
  await openGuide(page);
  await expect(guidePanel(page).getByText(`0 of ${TOTAL} done`)).toBeVisible();
});

test("keep default after trying a look and a theme puts the defaults back", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);
  const theme = await page.locator("html").getAttribute("data-theme");

  await picker.getByRole("button", { name: "original", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-look", "original");
  await action(picker, "keep default").click();
  await expect(page.locator("html")).toHaveAttribute("data-look", "modern");

  await picker.getByRole("button", { name: "nord", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "nord");
  await action(picker, "keep default").click();
  await action(picker, "keep default").click();
  await skipAndStart(picker);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme ?? "");
});

test("back returns to the look step and keeps the pick", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);

  await picker.getByRole("button", { name: "original", exact: true }).click();
  await action(picker, "next").click();
  await expectStep(picker, 2);
  await expect(action(picker, "back")).toBeVisible();

  await action(picker, "back").click();
  await expectStep(picker, 1);
  await expect(picker.getByRole("button", { name: "original", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});

test("the third step turns push on inside the dialog, with tweaks left shut", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);
  const tweaks = page.getByRole("dialog", { name: "tweaks" });

  await action(picker, "next").click();
  await action(picker, "next").click();
  await action(picker, "next").click();
  await expectStep(picker, 4);
  await expect(picker).toContainText("set up notifications");
  await expect(picker.getByRole("switch", { name: "push on this device" })).toBeEnabled();
  await expect(picker.getByRole("switch", { name: "push on this device" })).not.toBeChecked();
  await expect(action(picker, "done")).toBeDisabled();
  await expect(tweaks).toBeHidden();

  await skipAndStart(picker);
  await expect(tweaks).toBeHidden();
});

test("done after push is on shows what was picked and where to find more settings", async ({
  page,
}) => {
  const email = await newAccount(page);
  const picker = lookPicker(page);
  addPushDevice(email);

  await action(picker, "next").click();
  await action(picker, "next").click();
  await action(picker, "next").click();
  await expect(action(picker, "done")).toBeEnabled();
  await action(picker, "done").click();

  await expect(picker.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "all set");
  await expect(picker).toContainText("you're all set");
  await expect(picker.getByText("modern", { exact: true })).toBeVisible();
  await expect(picker.getByText("right-handed", { exact: true })).toBeVisible();
  await expect(picker.getByText("on for this device")).toBeVisible();
  await expect(picker).toContainText("open your menu at the top right, then tweaks");
  await expect(page.getByRole("dialog", { name: "tweaks" })).toBeHidden();

  await action(picker, "start").click();
  await expect(picker).toBeHidden();
  await expect.poll(() => userFlag(email, "look_picked")).toBe(true);

  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(
    page.getByRole("alert").filter({ hasText: "no notification channel works" })
  ).toBeHidden();
});

test("the hand step moves the app at once and keeps the pick after a reload", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);
  const html = page.locator("html");

  await action(picker, "next").click();
  await action(picker, "next").click();
  await expectStep(picker, 3);
  await expect(picker.getByRole("button", { name: "right-handed" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await picker.getByRole("button", { name: "left-handed" }).click();
  await expect(html).toHaveAttribute("data-hand", "left");
  await action(picker, "keep default").click();
  await expect(html).toHaveAttribute("data-hand", "right");

  await action(picker, "back").click();
  await picker.getByRole("button", { name: "left-handed" }).click();
  await action(picker, "next").click();
  await skipAndStart(picker);
  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(html).toHaveAttribute("data-hand", "left");
});

test("the preview mirrors with the hand: the tick box crosses to the other side of the text", async ({
  page,
}) => {
  await newAccount(page);
  const picker = lookPicker(page);
  const preview = picker.getByRole("complementary", { name: "preview" });
  const tick = preview.locator("[role=checkbox]").first();
  const text = preview.getByText("pay rent");
  const centre = async (locator: Locator) => {
    const box = await locator.boundingBox();
    if (!box) throw new Error("not on screen");
    return box.x + box.width / 2;
  };

  await action(picker, "next").click();
  await action(picker, "next").click();
  expect(await centre(tick)).toBeLessThan(await centre(text));

  await picker.getByRole("button", { name: "left-handed" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-hand", "left");
  expect(await centre(tick)).toBeGreaterThan(await centre(text));
  const row = await preview.getByText("pay rent").locator("xpath=ancestor::div[1]").boundingBox();
  const box = await tick.boundingBox();
  expect(row && box && row.x + row.width - (box.x + box.width)).toBeLessThan(24);
});

test("the preview shows the add button on the hand's side, with no input box", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);
  const preview = picker.getByRole("complementary", { name: "preview" });
  const add = preview.getByTestId("preview-add");
  const middle = async () => {
    const box = await preview.boundingBox();
    if (!box) throw new Error("not on screen");
    return box.x + box.width / 2;
  };
  const centre = async () => {
    const box = await add.boundingBox();
    if (!box) throw new Error("not on screen");
    return box.x + box.width / 2;
  };

  await action(picker, "next").click();
  await action(picker, "next").click();
  await expect(add).toBeVisible();
  await expect(preview).not.toContainText("add to");
  expect(await centre()).toBeGreaterThan(await middle());

  await picker.getByRole("button", { name: "left-handed" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-hand", "left");
  expect(await centre()).toBeLessThan(await middle());
});

test("on a phone the steps reached are buttons too, and jump back keeping their ticks", async ({
  page,
}) => {
  await newAccount(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const picker = lookPicker(page);
  const steps = picker.getByRole("navigation", { name: "setup steps" });

  await action(picker, "next").click();
  await action(picker, "next").click();
  await expectStep(picker, 3);
  await expect(steps.getByRole("button", { name: "look" })).toBeVisible();
  await expect(steps.getByRole("button", { name: "notifications" })).toHaveCount(0);

  await steps.getByRole("button", { name: "look" }).click();
  await expectStep(picker, 1);
  await expect(steps.getByRole("button", { name: "theme" })).toContainText("done");
  await expect(steps.getByRole("button", { name: "hand" })).toBeVisible();
  const box = await picker.boundingBox();
  expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true);
});

test("on a phone the all set screen has a back button to the last step", async ({ page }) => {
  await newAccount(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const picker = lookPicker(page);

  await action(picker, "next").click();
  await action(picker, "next").click();
  await action(picker, "next").click();
  await expectStep(picker, 4);
  await action(picker, "skip for now").click();
  await expect(picker).toContainText("you're all set");

  await action(picker, "back").click();
  await expectStep(picker, 4);
  await expect(picker).toContainText("set up notifications");
  await action(picker, "back").click();
  await expectStep(picker, 3);
});

test("the theme step offers a short list of dark and light themes, named", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);

  await action(picker, "next").click();
  const themes = picker.getByRole("group", { name: "theme" }).getByRole("button");
  await expect(themes).toHaveCount(FIRST_RUN_THEME_IDS.length);
  await expect(themes.filter({ hasText: "nord" })).toBeVisible();
  await expect(themes.filter({ hasText: /^light$/ })).toHaveCount(1);
  await expect(themes.filter({ hasText: "terminal" })).toHaveCount(0);
});

test("every step reached is a button and keeps its tick when you go back, the ones ahead are not", async ({
  page,
}) => {
  await newAccount(page);
  const picker = lookPicker(page);
  const steps = picker.getByRole("navigation", { name: "setup steps" });

  await expect(steps.getByRole("button")).toHaveCount(0);
  await picker.getByRole("button", { name: "original", exact: true }).click();
  await action(picker, "next").click();
  await action(picker, "next").click();
  await expectStep(picker, 3);
  await expect(steps.getByRole("button")).toHaveCount(2);
  await expect(steps.getByRole("button", { name: "look" })).toBeVisible();
  await expect(steps.getByRole("button", { name: "theme" })).toBeVisible();
  await expect(steps).toContainText("notifications");

  await steps.getByRole("button", { name: "look" }).click();
  await expectStep(picker, 1);
  await expect(picker.getByRole("button", { name: "original", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(steps.getByRole("button", { name: "theme" })).toContainText("done");
  await expect(steps.getByRole("button", { name: "hand" })).toBeVisible();
  await expect(steps.getByRole("button", { name: "notifications" })).toHaveCount(0);

  await steps.getByRole("button", { name: "hand" }).click();
  await expectStep(picker, 3);
  await expect(steps.getByRole("button", { name: "look" })).toContainText("done");
  await expect(steps.getByRole("button", { name: "theme" })).toContainText("done");
});

test("a wide screen shows a labelled preview beside the choices, a phone only the choices", async ({
  page,
}) => {
  await newAccount(page);
  const picker = lookPicker(page);
  const preview = picker.getByRole("complementary", { name: "preview" });

  await expect(preview).toBeVisible();
  await expect(preview).toContainText("this is only a preview of how heycapy will look");
  await expect(preview).not.toContainText("examples, not yours");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(preview).toBeHidden();
  await expect(picker).toBeVisible();
});

test("only the setup dialog is open for a new account, with tweaks shut", async ({ page }) => {
  await newAccount(page);
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByRole("dialog", { name: "tweaks" })).toBeHidden();
  await expect(guidePanel(page)).toBeHidden();
});

test("a tap outside the setup does not close it, only its own buttons do", async ({ page }) => {
  await newAccount(page);
  const picker = lookPicker(page);

  await page.mouse.click(5, 5);
  await expect(picker).toBeVisible();
  await page.mouse.click(1275, 795);
  await expect(picker).toBeVisible();

  await closeButton(picker).click();
  await expect(picker).toBeHidden();
});

test("on a short phone screen the setup scrolls and keeps its buttons in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 560 });
  await newAccount(page);
  const picker = lookPicker(page);
  await expect(action(picker, "next")).toBeInViewport();
  await expect(action(picker, "keep default")).toBeInViewport();
  const box = await picker.boundingBox();
  expect(box && box.y + box.height).toBeLessThanOrEqual(560);
});

test("an account from before the picker sees it once, closing it keeps the look", async ({
  page,
}) => {
  const email = await signUp(page);
  await expect.poll(() => userFlag(email, "look_picked")).toBe(true);
  resetLookPicked(email);

  await page.reload();
  await expect(lookPicker(page)).toBeVisible();
  await lookPicker(page).getByRole("button", { name: "[ x ]" }).click();
  await expect(lookPicker(page)).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-look", "original");
  await expect.poll(() => userFlag(email, "look_picked")).toBe(true);
  await expectGuideDone(page, 0);

  await page.reload();
  await expect(activeBucketTitle(page)).toHaveText("reminders");
  await expect(lookPicker(page)).toBeHidden();
});
