import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const REPO_ROOT = path.resolve(process.cwd(), "..", "..");
const OUT_DIR = path.join(REPO_ROOT, "docs", "assets", "screenshots");
const BRAND_DIR = path.join(REPO_ROOT, "docs", "assets", "branding");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(BRAND_DIR, { recursive: true });

const BASE_URL = process.env.CAPTURE_BASE_URL || "http://localhost:3000";

async function saveShot(page, dest) {
  const buf = await page.screenshot({ type: "png" });
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      fs.writeFileSync(dest, buf);
      return;
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
    }
  }
}

async function waitForStageScene(page, testId) {
  await page.locator(`[data-testid="${testId}"]`).waitFor({ state: "visible", timeout: 15000 });
  await page.waitForTimeout(450);
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  // 1. Desktop 2x Retina Context (1440x900 @ 2x DPR = 2880x1800)
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await desktop.newPage();

  // Shot 1: Landing Hero with 1-Tola Balance & Optical Prism
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await saveShot(page, path.join(OUT_DIR, "00-landing-hero-retina.png"));
  await saveShot(page, path.join(BRAND_DIR, "demo-video-banner.png"));

  // Shot 2: Stage S03 — Order #14 Issue Sealed (40.000 g + Bengali Read-Back + Dual Ed25519 R5)
  await page.goto(`${BASE_URL}/stage?step=S03`, { waitUntil: "networkidle" });
  await waitForStageScene(page, "scene-issue");
  await page.request.post(`${BASE_URL}/v1/demo/step`, { data: { step: "S03" } }).catch(() => {});
  await page.reload({ waitUntil: "networkidle" });
  await waitForStageScene(page, "scene-issue");
  await saveShot(page, path.join(OUT_DIR, "01-stage-issue-sealed.png"));

  // Shot 3: Stage S04 — Finished Piece (38.120 g) + Katran Scrap (0.500 g) Return & Bengali Voice Intake
  await page.goto(`${BASE_URL}/stage?step=S04`, { waitUntil: "networkidle" });
  await page.locator('[data-testid="stage-console"]').waitFor({ state: "visible", timeout: 15000 });
  await page.waitForTimeout(650);
  await saveShot(page, path.join(OUT_DIR, "02-stage-return-intake.png"));

  // Shot 4: Stage S07 — Deterministic +380mg Variance Flag + Live Google ADK LoopAgent Trace + Dispute Thread
  await page.goto(`${BASE_URL}/stage?step=S07`, { waitUntil: "networkidle" });
  await waitForStageScene(page, "scene-week");
  const adkBtn = page.locator('[data-testid="run-adk-mediator"]');
  if (await adkBtn.isVisible().catch(() => false)) {
    await adkBtn.click();
    await page.locator('[data-testid="adk-trace-box"]').waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(350);
  }
  await saveShot(page, path.join(OUT_DIR, "03-stage-reconcile-dispute.png"));

  // Shot 5: Stage S09 — Dual-Signed Weekly Settlement, GST & NPCI ₹5,040 UPI Intent
  await page.goto(`${BASE_URL}/stage?step=S09`, { waitUntil: "networkidle" });
  await page.locator('[data-testid="stage-console"]').waitFor({ state: "visible", timeout: 15000 });
  await page.waitForTimeout(650);
  await saveShot(page, path.join(OUT_DIR, "04-stage-settlement-upi.png"));

  // Reset story to full S13 state so Passport & Full 11-Event Hash Chain are populated
  await page.goto(`${BASE_URL}/stage?step=S13`, { waitUntil: "networkidle" });
  await page.waitForTimeout(650);

  // Shot 6: Lender Consented Work Passport & Browser WASM Verification
  await page.goto(`${BASE_URL}/lender/passport/ps-rafiq-w42-demo0001a`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await saveShot(page, path.join(OUT_DIR, "05-stage-work-passport.png"));

  // Shot 7: Append-Only SHA-256 Hash-Chain + Rust WASM Badge + BSA Sec 63 Certificate
  await page.goto(`${BASE_URL}/ledger`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await saveShot(page, path.join(OUT_DIR, "06-stage-chain-verifier.png"));

  // Shot 8: Jeweller <10s Counter Console — Capture 30.000 g & Mint Live QR Rule 55 Safe-Transit Pass!
  await page.goto(`${BASE_URL}/jeweller/issue`, { waitUntil: "networkidle" });
  await page.locator('[data-testid="scale-place"]').click();
  await page.waitForFunction(() => {
    const btn = document.querySelector('[data-testid="scale-capture"]');
    return btn && !btn.hasAttribute("disabled") && btn.getAttribute("data-disabled") !== "true";
  }, { timeout: 10000 });
  await page.locator('[data-testid="scale-capture"]').click();
  await page.waitForTimeout(250);
  await page.locator('[data-testid="live-issue-submit"]').click();
  await page.locator('[data-testid="live-issue-created"]').waitFor({ state: "visible", timeout: 10000 });
  await page.waitForTimeout(450);
  await saveShot(page, path.join(OUT_DIR, "08-jeweller-counter-issue-qr.png"));

  // Shot 9: Police / GST Mobile Squad Public QR Safe-Transit Verification Portal
  await page.goto(`${BASE_URL}/transit/TP-SHETTY-ORD14-DEMO`, { waitUntil: "networkidle" });
  await page.waitForTimeout(450);
  await saveShot(page, path.join(OUT_DIR, "09-transit-rule55-qr-portal.png"));

  await desktop.close();

  // 2. Mobile 3x Retina Context (390x844 @ 3x DPR = 1170x2532) — Hallmark Obsidian Dark Mode!
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const mPage = await mobile.newPage();
  await mPage.goto(`${BASE_URL}/karigar`, { waitUntil: "networkidle" });
  await mPage.evaluate(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.dataset.theme = "dark";
  });
  await mPage.waitForTimeout(450);
  await saveShot(mPage, path.join(OUT_DIR, "10-karigar-mobile-dark-3x.png"));

  await mobile.close();
  await browser.close();
  console.log("Captured all fresh 2x/3x Retina screenshots in", OUT_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
