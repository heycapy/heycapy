import { expect, type Locator, type Page } from "@playwright/test";

export function modal(page: Page, header: RegExp): Locator {
  return page.getByRole("dialog", { name: header });
}

export function settingsDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: /^bucket settings / });
}

export async function openSettings(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "bucket settings", exact: true }).click();
  const dialog = settingsDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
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

export async function switchTab(dialog: Locator, tab: "items" | "notifications" | "advanced") {
  await dialog.getByRole("button", { name: tab, exact: true }).click();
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

export async function openFromSettings(
  page: Page,
  tab: "notifications" | "advanced",
  button: string,
  header: RegExp
): Promise<{ settings: Locator; dialog: Locator }> {
  const settings = await openSettings(page);
  await switchTab(settings, tab);
  await option(settings, button).click();
  const dialog = modal(page, header);
  await expect(dialog).toBeVisible();
  return { settings, dialog };
}

// From the reminders page in tweaks, or from a channel opened there
export async function openNotificationSection(page: Page, section: string): Promise<Locator> {
  const panel = tweaksPanel(page);
  const row = panel.locator(`[data-page="${section}"]`);
  if (!(await row.isVisible())) await goBack(panel);
  if (section !== "reminders") await pressRows(panel, section);
  return panel;
}
