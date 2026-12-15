import { expect, test } from "@playwright/test";

test.describe("Five Post-Guidance Upgrades — Live Human Flow", () => {
  test("verifies /jeweller WIP shield, /jeweller/issue presets+anatomy+57mm QR, /transit arrival check, and /jeweller/returns", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`PAGEERROR: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`CONSOLE_ERROR: ${msg.text()}`);
    });

    // Reset backend cleanly to canonical S02 state first
    const resetRes = await page.request.post("http://127.0.0.1:8000/v1/demo/reset", {
      data: { to_step: "S02" },
    });
    expect(resetRes.ok()).toBeTruthy();

    // 1. /jeweller — WIP Valuation Card, -10% stress test, Local Bhav override & reset, Bank Audit PDF
    await page.goto("http://127.0.0.1:3000/jeweller", { waitUntil: "networkidle" });
    await expect(page.getByTestId("wip-inventory-shield-card")).toBeVisible();
    await expect(page.getByTestId("dash-commercial-privacy-strip")).toContainText("₹10/day");

    const val0 = await page.getByTestId("wip-stressed-value").innerText();
    await page.getByRole("radio", { name: "−10% drop" }).click();
    await expect(page.getByTestId("wip-stress-delta")).toBeVisible();
    const val10 = await page.getByTestId("wip-stressed-value").innerText();
    expect(val10).not.toBe(val0);

    await page.getByTestId("wip-edit-bhav-toggle").click();
    await page.locator("#wip-bhav-input").fill("130000");
    await page.getByTestId("wip-bhav-save").click();
    await expect(page.getByTestId("wip-rate-source")).toContainText("LOCAL BHAV");
    await page.screenshot({ path: "test-results/verify-jeweller.png", fullPage: true });

    // Reset local bhav back to official IBJA
    await page.getByTestId("wip-edit-bhav-toggle").click();
    await page.getByTestId("wip-bhav-reset").click();
    await expect(page.getByTestId("wip-rate-source")).toContainText("IBJA");

    const pdfHref = await page.getByTestId("wip-bank-audit-pdf").getAttribute("href");
    expect(pdfHref).toBeTruthy();
    const pdfRes = await page.request.get(`http://127.0.0.1:3000${pdfHref}`);
    expect(pdfRes.status()).toBe(200);
    expect((await pdfRes.body()).subarray(0, 5).toString("ascii")).toBe("%PDF-");

    // 2. /jeweller/issue — Regional presets, g/Tola toggle, Anatomy & KDM block, Non-KDM 911 ppt, Submit & 57mm QR
    await page.goto("http://127.0.0.1:3000/jeweller/issue", { waitUntil: "networkidle" });
    await page.getByRole("radio", { name: "Deccan 70/80" }).click();
    await expect(page.locator("#issue-fineness")).toHaveValue("700");
    await expect(page.getByTestId("issue-solder-preview")).toBeVisible();

    await page.getByRole("radio", { name: "Chickpet" }).click();
    await expect(page.locator("#issue-fineness")).toHaveValue("916");
    await page.locator("#issue-solder-type").selectOption("BANNED_CADMIUM_KDM:920");
    await expect(page.getByTestId("issue-kdm-alert")).toBeVisible();
    await expect(page.getByTestId("live-issue-submit")).toBeDisabled();

    // Switch to legal Non-KDM Ag-Cu-Zn 750 ppt + 2000 mg lac on 40g parcel -> predicted 911 ppt
    await page.locator("#issue-solder-type").selectOption("NON_KDM_AG_CU_ZN:750");
    await page.locator("#issue-stone").fill("0");
    await page.locator("#issue-lac").fill("2000");
    await page.getByRole("radio", { name: "40 g" }).click();
    await page.getByTestId("scale-place").click();
    await expect(page.getByTestId("scale-capture")).toBeEnabled({ timeout: 8000 });
    await page.getByTestId("scale-capture").click();
    await page.getByRole("radio", { name: "Tola (11.664 g)" }).click();
    await expect(page.getByTestId("issue-solder-preview")).toContainText("38.000 g");
    await expect(page.getByTestId("issue-solder-preview")).toContainText("910‰");

    await page.getByTestId("live-issue-submit").click();
    await expect(page.getByTestId("live-issue-created")).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId("live-issue-created")).toContainText("BANK-OTP BILATERAL CUSTODY ARTIFACT");
    await page.getByTestId("transit-thermal-toggle").click();
    await expect(page.getByTestId("transit-thermal-preview")).toBeVisible();
    await page.screenshot({ path: "test-results/verify-issue.png", fullPage: true });

    // 3. /transit/TP-SHETTY-ORD14-DEMO — Verify signature, direction, seal, 57mm slip, Arrival Re-Weigh (CLEAN & TAMPER)
    await page.goto("http://127.0.0.1:3000/transit/TP-SHETTY-ORD14-DEMO", { waitUntil: "networkidle" });
    await expect(page.getByTestId("transit-sig-badge")).toContainText("ED25519 VERIFIED");
    await expect(page.getByTestId("transit-direction-badge")).toContainText("OUTWARD FOR JOB WORK");
    await expect(page.getByTestId("transit-seal-serial")).toContainText("SEAL-");

    await page.getByTestId("arrival-verify-btn").click();
    await expect(page.getByTestId("transit-arrival-status")).toContainText("CLEARED ON ARRIVAL");

    await page.locator("#arrival-grams-input").fill("39.860");
    await page.getByTestId("arrival-verify-btn").click();
    await expect(page.getByTestId("transit-arrival-status")).toContainText("TAMPER ALERT");
    await page.getByTestId("transit-thermal-toggle").click();
    await expect(page.getByTestId("transit-thermal-preview")).toBeVisible();
    await page.screenshot({ path: "test-results/verify-transit.png", fullPage: true });

    // 4. /jeweller/returns — Verify Tola toggle & Ornament Anatomy drawer
    await page.goto("http://127.0.0.1:3000/jeweller/returns", { waitUntil: "networkidle" });
    await page.getByTestId("ret-anatomy-toggle").click();
    await expect(page.getByTestId("ret-solder-preview")).toBeVisible();
    await page.getByRole("radio", { name: "Tola (11.664 g)" }).click();

    expect(errors).toEqual([]);
  });
});
