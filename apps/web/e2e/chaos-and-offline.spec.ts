import { test, expect } from "@playwright/test";

test("CP-12-4: Client-side Rust WASM Tamper Simulator, Offline Outbox Chaos & Rule 55 Transit Pass", async ({
  page,
  context,
}) => {
  // 1. Verify Rust WASM Tamper Simulator flips VERIFIED -> TAMPER DETECTED -> VERIFIED in browser
  await page.goto("/", { waitUntil: "networkidle" });
  const playground = page.getByTestId("wasm-tamper-playground");
  await expect(playground).toContainText("VERIFIED");

  await page.getByTestId("wasm-tamper-toggle").click();
  await expect(playground).toContainText("TAMPER DETECTED");
  await expect(playground).toContainText("39.999 g");

  await page.getByTestId("wasm-tamper-toggle").click();
  await expect(playground).toContainText("VERIFIED");

  // 2. Offline Basement / Subway Chaos Test on `/karigar` IndexedDB Outbox
  await page.goto("/karigar", { waitUntil: "networkidle" });
  const outboxPanel = page.getByTestId("karigar-offline-outbox");
  await expect(outboxPanel).toBeVisible();

  await context.setOffline(true);
  await page.getByRole("button", { name: /Queue offline safety note/i }).click();
  await expect(outboxPanel).toContainText("1 unsynced item(s)");

  await context.setOffline(false);
  await page.getByRole("button", { name: /Flush 1 to \/v1\/sync/i }).click();
  await expect(outboxPanel).toContainText("0 unsynced item(s)");

  // 3. Public Police / GST Rule 55 Safe-Transit Verification Portal
  await page.goto("/transit/TP-SHETTY-ORD14-DEMO", { waitUntil: "networkidle" });
  await expect(page.getByText(/^R55-\d{4}-[A-Z0-9]+$/)).toBeVisible();
  await expect(page.getByText("ED25519 SIGNATURE VERIFIED", { exact: true })).toBeVisible();
  await expect(page.getByText("40.000 g")).toBeVisible();
});
