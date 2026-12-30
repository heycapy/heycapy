import { v7 as uuidv7 } from "uuid";
import { test, expect, type Locator, type Page } from "@playwright/test";
import Database from "better-sqlite3";
import { E2E_DATABASE_FILE } from "../helpers/env";
import {
  openEditForm,
  assignOnly,
  addItemButton,
  createAndSelectBucket,
  editForm,
  itemRow,
  newItemForm,
  uniqueName,
  openDetail,
} from "../helpers/buckets";
import { login, uniqueEmail } from "../helpers/login";
import { giveOwnSmtp } from "../helpers/email";
import { closeDialog, field, openSettings, settingsDialog, switchTab } from "../helpers/settings";

test.use({ timezoneId: "Asia/Kolkata" });

async function pickTomorrowAtNine(page: Page, form: Locator) {
  await openDetail(form, "date");
  await page.getByRole("button", { name: "tomorrow", exact: true }).click();
  await form.getByRole("button", { name: /^time: / }).click();
  const picker = page.getByRole("dialog", { name: "pick a time" });
  await picker
    .getByRole("group", { name: "hour" })
    .getByRole("button", { name: "9", exact: true })
    .click();
  await picker.getByRole("button", { name: ":00", exact: true }).click();
  await picker.getByRole("button", { name: "am", exact: true }).click();
  await picker.getByRole("button", { name: "done", exact: true }).click();
  await expect(form.getByRole("button", { name: "time: 9 am" })).toBeVisible();
}

// A bucket the India owner shares with a member in London
function seedSharedBucket(ownerEmail: string, memberEmail: string, title?: string): number {
  giveOwnSmtp(ownerEmail);
  const db = new Database(E2E_DATABASE_FILE);
  const id = (email: string) =>
    (db.prepare("select id from users where email = ?").get(email) as { id: number }).id;
  const setZone = db.prepare("update user_settings set timezone = ? where user_id = ?");
  setZone.run("Asia/Kolkata", id(ownerEmail));
  setZone.run("Europe/London", id(memberEmail));
  const { id: bucketId } = db
    .prepare(
      "insert into buckets (user_id, name, notifications_rules) values (?, ?, ?) returning id"
    )
    .get(id(ownerEmail), `family ${Date.now()}`, "{}") as {
    id: number;
  };
  db.prepare("insert into bucket_members (bucket_id, user_id) values (?, ?)").run(
    bucketId,
    id(memberEmail)
  );
  // Everyone in it picked email for their reminders
  db.prepare("update bucket_members set channels = ? where bucket_id = ?").run(
    JSON.stringify({ medium: ["email"], webhooks: [] }),
    bucketId
  );
  if (title) {
    // Set in India for 09:00 UTC in three days, and assigned to the member, who has no email
    const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    const { id: itemId } = db
      .prepare(
        "insert into items (id, bucket_id, user_id, title, deadline, deadline_timezone) values (?, ?, ?, ?, ?, 'Asia/Kolkata') returning id"
      )
      .get(uuidv7(), bucketId, id(ownerEmail), title, Date.parse(`${day}T09:00:00Z`) / 1000) as {
      id: string;
    };
    db.prepare("insert into item_assignees (item_id, user_id) values (?, ?)").run(
      itemId,
      id(memberEmail)
    );
    db.prepare("update user_settings set notifications_email = 0 where user_id = ?").run(
      id(memberEmail)
    );
  }
  db.close();
  return bucketId;
}

test("a bucket shared across timezones says where everyone is", async ({ page, browser }) => {
  const ownerEmail = uniqueEmail("e2e-tz-owner");
  await login(page, ownerEmail);
  const london = await browser.newContext({ timezoneId: "Europe/London" });
  const memberEmail = uniqueEmail("e2e-tz-member");
  await login(await london.newPage(), memberEmail);
  await london.close();
  const bucketId = seedSharedBucket(ownerEmail, memberEmail);

  await page.goto(`/?bucket=${bucketId}`);
  await expect(page.getByText("people here are in 2 timezones · India, UK")).toBeVisible();

  await page.getByRole("button", { name: "bucket settings", exact: true }).click();
  await page.getByRole("button", { name: "members", exact: true }).click();
  const rows = page.getByRole("listitem");
  await expect(rows.nth(0)).toContainText("ownerIndia");
  await expect(rows.nth(1)).toContainText(
    /memberUK · \d{1,2}(:\d\d)?(am|pm) now · \d:\d\d h behind you\[/
  );

  await page.getByRole("button", { name: "notifications", exact: true }).click();
  await expect(field(settingsDialog(page), "all-day items ring at")).toContainText(
    "each person gets this on their own clock"
  );
});

test("a bucket on one clock doesn't mention clocks in its rules", async ({ page }) => {
  await login(page, uniqueEmail("e2e-tz-solo"));
  await createAndSelectBucket(page, uniqueName("solo"));
  const settings = await openSettings(page);
  await switchTab(settings, "notifications");
  const remindAt = field(settings, "all-day items ring at");
  await expect(remindAt).toContainText("for items with a date but no time");
  await expect(remindAt).not.toContainText("each person gets this on their own clock");
  await closeDialog(settings);

  await addItemButton(page).click();
  const dialog = newItemForm(page);
  await dialog.locator("textarea").first().fill("water the plants");
  await pickTomorrowAtNine(page, dialog);
  await expect(dialog.getByRole("group", { name: "time on" })).toHaveCount(0);
});

test("a timed item shows the time on the other clock that matters", async ({ page, browser }) => {
  const ownerEmail = uniqueEmail("e2e-tz-owner");
  await login(page, ownerEmail);
  const london = await browser.newContext({ timezoneId: "Europe/London" });
  const member = await london.newPage();
  const memberEmail = uniqueEmail("e2e-tz-member");
  await login(member, memberEmail);
  const title = `call the bank ${Date.now()}`;
  const bucketId = seedSharedBucket(ownerEmail, memberEmail, title);

  await page.goto(`/?bucket=${bucketId}`);
  await expect(itemRow(page, title)).toContainText(/\(\d{1,2}(am|pm) for \w+\)/);
  await member.goto(`/?bucket=${bucketId}`);
  await expect(itemRow(member, title)).toContainText(/\(\d{1,2}:30pm India\)/);

  await openEditForm(page, title);
  const picker = editForm(page);
  await openDetail(picker, "assignee");
  await expect(picker.getByRole("button", { name: /\(you\)\s*India$/ })).toBeVisible();
  await expect(picker.getByRole("button", { name: /\sUK · no reminders set up$/ })).toBeVisible();
  await london.close();
});

// The deadline as it reads on a clock, from the database. A new item shows on screen from the
// device's queue first, so wait for the server to have it
async function savedDeadline(
  title: string
): Promise<{ zone: string; at: (zone: string) => string }> {
  const read = () => {
    const db = new Database(E2E_DATABASE_FILE);
    const row = db
      .prepare("select deadline, deadline_timezone from items where title = ?")
      .get(title) as { deadline: number; deadline_timezone: string } | undefined;
    db.close();
    return row;
  };
  await expect.poll(() => read() !== undefined).toBe(true);
  const row = read();
  if (!row) throw new Error(`no item titled ${title}`);
  return {
    zone: row.deadline_timezone,
    at: (zone) =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(row.deadline * 1000)),
  };
}

test("a time for someone on another clock is set on theirs, unless picked by hand", async ({
  page,
  browser,
}) => {
  const ownerEmail = uniqueEmail("e2e-tz-owner");
  await login(page, ownerEmail);
  const london = await browser.newContext({ timezoneId: "Europe/London" });
  const memberEmail = uniqueEmail("e2e-tz-member");
  await login(await london.newPage(), memberEmail);
  await london.close();
  const bucketId = seedSharedBucket(ownerEmail, memberEmail);
  await page.goto(`/?bucket=${bucketId}`);
  await expect(page.getByText("people here are in 2 timezones · India, UK")).toBeVisible();

  const dialog = newItemForm(page);
  const clocks = dialog.getByRole("group", { name: "time on" });
  const assignTo = (name: RegExp | null) => assignOnly(dialog, name);

  const forSam = `call the bank ${Date.now()}`;
  await addItemButton(page).click();
  await dialog.locator("textarea").first().fill(forSam);
  await pickTomorrowAtNine(page, dialog);
  await expect(clocks.getByRole("button", { name: "India" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await assignTo(/\sUK( · no reminders set up)?$/);
  await expect(clocks.getByRole("button", { name: "UK" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("button", { name: "time: 9 am" })).toBeVisible();
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(itemRow(page, forSam)).toBeVisible();
  const sams = await savedDeadline(forSam);
  expect(sams.zone).toBe("Europe/London");
  expect(sams.at("Europe/London")).toBe("09:00");

  const onIndia = `pay the gardener ${Date.now()}`;
  await addItemButton(page).click();
  await dialog.locator("textarea").first().fill(onIndia);
  await pickTomorrowAtNine(page, dialog);
  await assignTo(/\sUK( · no reminders set up)?$/);
  await clocks.getByRole("button", { name: "India" }).click();
  await assignTo(null);
  await expect(clocks.getByRole("button", { name: "India" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await assignTo(/\sUK( · no reminders set up)?$/);
  await expect(clocks.getByRole("button", { name: "India" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(dialog.getByRole("button", { name: "time: 9 am" })).toBeVisible();
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(itemRow(page, onIndia)).toBeVisible();
  const indias = await savedDeadline(onIndia);
  expect(indias.zone).toBe("Asia/Kolkata");
  expect(indias.at("Asia/Kolkata")).toBe("09:00");
});

test("the time field shows everyone's time and warns softly about their nights", async ({
  page,
  browser,
}) => {
  const ownerEmail = uniqueEmail("e2e-tz-owner");
  await login(page, ownerEmail);
  const london = await browser.newContext({ timezoneId: "Europe/London" });
  const memberEmail = uniqueEmail("e2e-tz-member");
  await login(await london.newPage(), memberEmail);
  await london.close();
  const bucketId = seedSharedBucket(ownerEmail, memberEmail);
  const db = new Database(E2E_DATABASE_FILE);
  db.prepare(
    "update user_settings set quiet_hours_from = '23:00', quiet_hours_to = '08:00' where user_id = (select id from users where email = ?)"
  ).run(memberEmail);
  db.close();
  await page.goto(`/?bucket=${bucketId}`);
  await expect(page.getByText("people here are in 2 timezones · India, UK")).toBeVisible();

  const dialog = newItemForm(page);
  const preview = dialog.getByTestId("time-preview");
  const title = `call the bank ${Date.now()}`;
  await addItemButton(page).click();
  await dialog.locator("textarea").first().fill(title);
  await pickTomorrowAtNine(page, dialog);
  await expect(preview).toHaveText(/^\d{1,2}:30am for \S+ · 9am for you$/);
  await expect(dialog.getByRole("status")).toHaveText(
    /^⚠ at night for (\S+) · \1's quiet hours hold the reminder until after it's due$/
  );

  await assignOnly(dialog, /\sUK( · no reminders set up)?$/);
  await expect(preview).toHaveText(/^9am for \S+ · \d{1,2}:30pm for you$/);
  await expect(dialog.getByRole("status")).toHaveCount(0);

  await dialog
    .getByRole("group", { name: "time on" })
    .getByRole("button", { name: "India" })
    .click();
  await expect(dialog.getByRole("status")).toHaveText(/quiet hours hold the reminder/);
  await dialog.getByRole("button", { name: "add", exact: true }).click();
  await expect(itemRow(page, title)).toBeVisible();
});
