import { test, expect } from "@playwright/test";
import { authState } from "../helpers/auth";
import { openTweaks, goBack, pressRows, tweaksPanel } from "../helpers/settings";

test.use({ storageState: authState("feedback") });

test("feedback is sent from tweaks and it says thanks", async ({ page }) => {
  await page.goto("/");
  await openTweaks(page, "feedback");

  const send = page.getByRole("button", { name: /^\[\s*send\s*\]$/ });
  await expect(
    page.getByText("the page you're on, the app version and your browser")
  ).toBeVisible();
  await expect(send).toBeDisabled();

  await page.getByRole("textbox", { name: "feedback" }).fill("the trash won't open");
  await send.click();

  await expect(page.getByRole("status").filter({ hasText: "got it. thanks." })).toBeVisible();

  await goBack(tweaksPanel(page));
  await pressRows(tweaksPanel(page), "feedback");
  await expect(page.getByText("got it. thanks.")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "feedback" })).toHaveValue("");
});
