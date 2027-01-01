import { expect, type Locator, type Page } from "@playwright/test";

export function modal(page: Page, header: RegExp): Locator {
  return page.getByRole("dialog", { name: header });
}

// Its title follows the page that is open, so it is found by its body
export function settingsDialog(page: Page): Locator {
  return page.getByRole("dialog").filter({ has: page.locator("[data-bucket-settings]") });
}

// Pages are pressed in order, like "advanced" and then "telegram buttons"
export async function openSettings(page: Page, ...pages: string[]): Promise<Locator> {
  await page.getByRole("button", { name: "bucket settings", exact: true }).click();
  const dialog = settingsDialog(page);
  await expect(dialog).toBeVisible();
  await openPage(dialog, ...pages);
  return dialog;
}

export async function openPage(dialog: Locator, ...pages: string[]): Promise<void> {
  for (const name of pages) {
    await dialog.locator(`[data-page="${name}"]`).click();
    await expect(dialog).toHaveAccessibleName(new RegExp(`^${name} `));
  }
}

// A setting that shows what is picked and offers the rest in a menu
export function settingRow(dialog: Locator, label: string): Locator {
  return dialog
    .locator('button[aria-haspopup="menu"]')
    .filter({ has: dialog.page().getByText(label, { exact: true }) });
}

export function menuChoice(dialog: Locator, label: string, choice: string): Locator {
  const menu = dialog.getByRole("menu", { name: label, exact: true });
  return menu
    .getByRole("menuitemradio", { name: choice, exact: true })
    .or(menu.getByRole("menuitemcheckbox", { name: choice, exact: true }));
}

export async function choose(dialog: Locator, label: string, choice: string): Promise<void> {
  await settingRow(dialog, label).click();
  await menuChoice(dialog, label, choice).click();
}

export async function expectValue(
  dialog: Locator,
  label: string,
  value: string | RegExp
): Promise<void> {
  await expect(settingRow(dialog, label).locator("[data-value]")).toHaveText(value);
}

// Rows still following tweaks say so under their label
export async function expectFromTweaks(dialog: Locator, label: string, following = true) {
  await expect(settingRow(dialog, label).getByText("as set in tweaks")).toHaveCount(
    following ? 1 : 0
  );
}

export function switchRow(dialog: Locator, label: string): Locator {
  return optionGroup(dialog, label);
}

// The panel keeps its place while its title follows the page that is open
export function tweaksPanel(page: Page): Locator {
  return page.locator('[role="dialog"][data-from="left"]');
}

// Rows are pressed in order, like "capy" and then "ai"
export async function openTweaks(page: Page, ...rows: string[]): Promise<Locator> {
  await page.getByRole("button", { name: "tweaks", exact: true }).click();
  const panel = tweaksPanel(page);
  await expect(panel).toBeVisible();
  await pressRows(panel, ...rows);
  return panel;
}

export async function pressRows(panel: Locator, ...rows: string[]): Promise<void> {
  for (const row of rows) {
    await panel.locator(`[data-page="${row}"]`).click();
    await expect(panel).toHaveAccessibleName(row);
  }
}

export async function goBack(panel: Locator): Promise<void> {
  await panel.getByRole("button", { name: "back", exact: true }).click();
}

export async function saveSettings(dialog: Locator): Promise<void> {
  await dialog.getByRole("button", { name: "[ save ]", exact: true }).click();
  await expect(dialog).not.toBeVisible();
}

export async function closeDialog(dialog: Locator): Promise<void> {
  await dialog.getByRole("button", { name: "[ x ]", exact: true }).click();
  await expect(dialog).not.toBeVisible();
}

// Label + hint + control wrapper, past the row a label shares with its "from tweaks" tag
export function field(dialog: Locator, label: string): Locator {
  return dialog
    .locator("label")
    .filter({ hasText: new RegExp(`^${label}$`) })
    .locator("xpath=ancestor::div[not(@data-label-row)][1]");
}

export function optionGroup(scope: Locator, name: string): Locator {
  return scope.getByRole("group", { name, exact: true });
}

export function option(scope: Locator, name: string): Locator {
  return scope.getByRole("button", { name, exact: true });
}

export async function expectSelected(button: Locator, selected = true): Promise<void> {
  await expect(button).toHaveAttribute("aria-pressed", String(selected));
}

export function nameInput(dialog: Locator): Locator {
  return dialog.getByLabel("name", { exact: true });
}

// From the reminders page in tweaks, or from a channel opened there
export async function openNotificationSection(page: Page, section: string): Promise<Locator> {
  const panel = tweaksPanel(page);
  const row = panel.locator(`[data-page="${section}"]`);
  if (!(await row.isVisible())) await goBack(panel);
  if (section !== "reminders") await pressRows(panel, section);
  return panel;
}
