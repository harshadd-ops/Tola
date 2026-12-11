import { expect, test } from "@playwright/test";

const API = process.env.PLAYWRIGHT_API_URL || "http://127.0.0.1:8000";

test.describe("Online Gold Khata repositioning & Dual-POV live demo", () => {
  test("landing page leads with Online Gold Khata, 99%/1% reality, competitor table, and WASM proof", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByText(/online gold khata/i).first()).toBeVisible();
    await expect(page.getByText(/99% of days run on trust/i)).toBeVisible();

    const comparison = page.getByTestId("competitor-comparison");
    await expect(comparison).toBeVisible();
    await expect(comparison).toContainText("Marg, Jwelly, Online Munim");
    await expect(comparison).toContainText("Khatabook / OkCredit");
    await expect(comparison).toContainText("Free forever");

    await expect(page.getByTestId("wasm-tamper-playground")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("/stage shows unmistakable Dual-POV handoff, instant Rule 55 pass after S03, 99%/1% weekly strip, and Bank POV on S11", async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

    await request.post(`${API}/v1/demo/reset`, { data: {} });
    await page.goto("/stage?step=S01");
    await expect(page.getByTestId("story-rail")).toHaveAttribute("data-ready", "true");

    // S01: Shop Owner active, Karigar Phone live synced
    await expect(page.getByTestId("stage-console-pov")).toContainText("SHOP OWNER VIEW");
    await expect(page.getByTestId("stage-console-pov")).toContainText("ACTIVE NOW");
    await expect(page.getByTestId("stage-phone-pov")).toContainText("KARIGAR'S PHONE");
    await expect(page.getByTestId("stage-phone-pov")).toContainText("LIVE SYNCED");

    // Advance through S01 -> S02 -> S03
    await page.getByTestId("scale-place").click();
    await expect(page.getByTestId("scale-status")).toContainText("Stable", { timeout: 6000 });
    await page.getByTestId("scale-capture").click();
    await page.getByTestId("sign-issue").click();

    // S03: Focus hands off cleanly to Rafiq's Phone
    await expect(page.getByTestId("rail-step-id")).toContainText("S03");
    await expect(page.getByTestId("stage-console-pov")).toContainText("LOOK AT RAFIQ'S PHONE");
    await expect(page.getByTestId("stage-phone-pov")).toContainText("RAFIQ'S TURN");

    await page.getByTestId("readback-play").click();
    await page.getByTestId("phone-haan-issue").click();

    // Instant QR GST Rule 55 Transit Pass surfaces immediately on both sides
    await expect(page.getByTestId("issue-transit-pass-ready")).toBeVisible();
    await expect(page.getByTestId("issue-transit-pass-ready")).toContainText("R55-0014-SHETTY");
    await expect(page.getByTestId("phone-issue-sealed")).toContainText("QR Rule 55 Transit Pass saved offline");

    // S05: 99% normal vs 1% rare exception summary strip
    await page.getByTestId("rail-step-S05").click();
    await expect(page.getByTestId("rail-step-id")).toContainText("S05");
    await page.getByTestId("run-week").click();
    const summary = page.getByTestId("week-99-1-summary");
    await expect(summary).toBeVisible();
    await expect(summary).toContainText("NORMAL 99% FLOW");
    await expect(summary).toContainText("2 OF 3 OK");
    await expect(summary).toContainText("RARE 1% EXCEPTION");

    // S11: Left panel switches cleanly to Co-op Bank View
    await page.getByTestId("rail-step-S11").click();
    await expect(page.getByTestId("rail-step-id")).toContainText("S11");
    await expect(page.getByTestId("stage-console-pov")).toContainText("CO-OP BANK VIEW");
    await expect(page.getByTestId("stage-console-pov")).toContainText("Meera Rao");

    expect(errors).toEqual([]);
  });

  test("standalone /jeweller and /karigar pages reflect Online Gold Khata framing and smooth POV switching", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

    await page.goto("/jeweller", { waitUntil: "networkidle" });
    await expect(page.getByText("ONLINE GOLD KHATA", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Karigar phone view/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Dual-screen demo/i })).toBeVisible();

    // Practical AI Smart Khata Tools: Gold Watchdog & Read-Only Parchi/CSV Importer
    await page.getByTestId("watchdog-run").click();
    await expect(page.getByTestId("watchdog-result")).toBeVisible();
    await expect(page.getByTestId("watchdog-result")).toContainText("GUARDRAIL PASS");

    await page.getByRole("radio", { name: /Import old parchi or CSV draft parser/i }).click();
    await page.getByTestId("onboarding-load-sample").click();
    await page.getByTestId("onboarding-parse-btn").click();
    await expect(page.getByTestId("onboarding-draft-table")).toBeVisible();
    await expect(page.getByTestId("onboarding-draft-table")).toContainText("UNVERIFIED_DRAFT");
    await expect(page.getByTestId("onboarding-draft-table")).toContainText("NEEDS REVIEW");

    await page.goto("/karigar", { waitUntil: "networkidle" });
    await expect(page.getByText(/MY FREE GOLD PASSBOOK/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Shop owner view/i })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
