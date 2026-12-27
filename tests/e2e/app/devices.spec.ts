import { test, expect } from "@playwright/test";
import { SYNC_PROTOCOL_HEADER, SYNC_PROTOCOL_VERSION } from "@heycapy/core/sync/constants";
import { authState, specUserEmail } from "../helpers/auth";

test.use({ storageState: authState("devices"), viewport: { width: 390, height: 844 } });

test("a device signed in to the app can be signed out from tweaks", async ({ page, request }) => {
  const email = specUserEmail("devices");
  const sent = await request.post("/api/v1/auth/otp", { data: { email } });
  const { devCode } = (await sent.json()) as { devCode: string };
  const signedIn = await request.post("/api/v1/auth/token", {
    data: { email, code: devCode, deviceName: "Test iPhone" },
  });
  const { token } = (await signedIn.json()) as { token: string };
  const pull = async () =>
    (
      await request.get("/api/v1/sync/pull?cursor=0", {
        headers: {
          authorization: `Bearer ${token}`,
          [SYNC_PROTOCOL_HEADER]: String(SYNC_PROTOCOL_VERSION),
        },
      })
    ).status();
  expect(await pull()).toBe(200);

  await page.goto("/");
  await page.getByRole("button", { name: "your menu", exact: true }).click();
  await page.getByRole("button", { name: "tweaks" }).click();
  await page.getByRole("button", { name: "account", exact: true }).click();

  await page.getByRole("button", { name: "sign out Test iPhone" }).click();
  expect(await pull()).toBe(200);
  await page.getByRole("button", { name: "confirm" }).click();
  await expect(page.getByText("signed-in devices")).toHaveCount(0);
  expect(await pull()).toBe(401);
});
