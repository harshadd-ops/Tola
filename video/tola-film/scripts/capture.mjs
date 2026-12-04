// Capture real Tola product screens at 1920x1080 @2x DPR + card bounding boxes -> public/live/*.png, src/live-layout.json
// Strictly uses PII-safe synthetic demo identities (Suresh Shetty, Rafiq Sheikh, Manjunath Achar) on localhost:3000.
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer";

const BASE = process.env.APP_URL ?? "http://localhost:3000";
const LIVE_DIR = path.resolve("public/live");
fs.mkdirSync(LIVE_DIR, { recursive: true });

const SENSITIVE = [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function savePng(page, name) {
  const buf = await page.screenshot({ type: "png", fullPage: false });
  fs.writeFileSync(path.join(LIVE_DIR, `${name}.png`), buf);
}

async function getBoxes(page, texts) {
  return page.evaluate((map) => {
    const out = {};
    for (const [k, t] of Object.entries(map)) {
      const el = [...document.querySelectorAll("h1,h2,h3,h4,div,span,p,section,td,button,a")]
        .filter((e) => (e.textContent || "").trim().includes(t))
        .sort((a, b) => (a.textContent || "").length - (b.textContent || "").length)[0];
      if (!el) continue;
      let card = el;
      for (let i = 0; i < 6 && card.parentElement; i++) {
        card = card.parentElement;
        const r = card.getBoundingClientRect();
        if (getComputedStyle(card).borderRadius !== "0px" && r.width > 260 && r.height > 80) break;
      }
      const r = card.getBoundingClientRect();
      out[k] = {
        x: Math.max(0, Math.round(r.x)),
        y: Math.max(0, Math.round(r.y)),
        w: Math.min(1920, Math.round(r.width)),
        h: Math.min(1080, Math.round(r.height)),
      };
    }
    return out;
  }, texts);
}

const b = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });

const mask = () =>
  p.evaluate((srcs) => {
    const res = srcs.map((s) => new RegExp(s));
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length) continue;
      if (res.some((r) => r.test(el.textContent || ""))) el.style.filter = "blur(6px)";
    }
  }, SENSITIVE.map((r) => r.source));

const layout = {};

// 1. Hero landing
await p.goto(`${BASE}/`, { waitUntil: "networkidle2", timeout: 60000 });
await wait(1000);
await mask();
await savePng(p, "hero");
layout.hero = { boxes: await getBoxes(p, { headline: "Two signatures", slip: "Shetty Jewellers" }) };

// 2. Counter Issue + Live QR Rule 55 Safe-Transit Pass
await p.goto(`${BASE}/jeweller/issue`, { waitUntil: "networkidle2", timeout: 60000 });
await wait(500);
await p.click('[data-testid="scale-place"]');
await p.waitForFunction(() => {
  const btn = document.querySelector('[data-testid="scale-capture"]');
  return btn && !btn.hasAttribute("disabled") && btn.getAttribute("data-disabled") !== "true";
}, { timeout: 10000 });
await p.click('[data-testid="scale-capture"]');
await wait(250);
await p.click('[data-testid="live-issue-submit"]');
await p.waitForSelector('[data-testid="live-issue-created"]', { timeout: 10000 });
await wait(500);
await mask();
await savePng(p, "counter");
layout.counter = { boxes: await getBoxes(p, { scale: "Live reading", transit: "Rule 55 Safe-Transit Pass" }) };

// 3. Stage S03 — Order #14 Issue + Bengali Read-Back on Karigar Phone
await p.goto(`${BASE}/stage?step=S03`, { waitUntil: "networkidle2", timeout: 60000 });
await p.waitForSelector('[data-testid="scene-issue"]', { timeout: 15000 });
await wait(700);
await mask();
await savePng(p, "cosign");
layout.cosign = { boxes: await getBoxes(p, { order: "Rafiq Sheikh", phone: "হ্যাঁ" }) };

// 4. Stage S07 — Reconcile +380mg Variance + Google ADK LoopAgent Trace
await p.goto(`${BASE}/stage?step=S07`, { waitUntil: "networkidle2", timeout: 60000 });
await p.waitForSelector('[data-testid="scene-week"]', { timeout: 15000 });
await wait(500);
const adkBtn = await p.$('[data-testid="run-adk-mediator"]');
if (adkBtn) {
  await adkBtn.click();
  await p.waitForSelector('[data-testid="adk-trace-box"]', { timeout: 10000 }).catch(() => {});
  await wait(450);
}
await mask();
await savePng(p, "reconcile");
layout.reconcile = { boxes: await getBoxes(p, { flag: "+0.380", adk: "TolaDisputeMediationLoop" }) };

// 5. Stage S13 -> Work Passport + Chain Verifier
await p.goto(`${BASE}/stage?step=S13`, { waitUntil: "networkidle2", timeout: 60000 });
await wait(600);
await p.goto(`${BASE}/lender/passport/ps-rafiq-w42-demo0001a`, { waitUntil: "networkidle2", timeout: 60000 });
await wait(600);
await mask();
await savePng(p, "passport");
layout.passport = { boxes: await getBoxes(p, { volume: "194.000", verify: "Verify signature" }) };

await p.goto(`${BASE}/ledger`, { waitUntil: "networkidle2", timeout: 60000 });
await wait(600);
await mask();
await savePng(p, "ledger");
layout.ledger = { boxes: await getBoxes(p, { wasm: "Rust WASM verified", bsa: "BSA 2023 Sec 63" }) };

// Copy our crisp Android Low-Spec + Polyglot Architecture plates into public/live/ too
fs.copyFileSync(path.resolve("../../docs/assets/screenshots/07-android-lowspec-glance.png"), path.join(LIVE_DIR, "android.png"));
fs.copyFileSync(path.resolve("../../docs/assets/architecture/polyglot-architecture-v2.png"), path.join(LIVE_DIR, "architecture.png"));
fs.copyFileSync(path.resolve("../../docs/assets/screenshots/09-transit-rule55-qr-portal.png"), path.join(LIVE_DIR, "transit.png"));

// Brand mark PNG for title/outro cards
fs.mkdirSync(path.resolve("public/brand"), { recursive: true });
const emblemCandidates = [
  path.resolve("../../artifacts/pitch_deck_assets/slide01_tola_emblem.png"),
  path.resolve("../../public/icon-512.png"),
  path.resolve("../../docs/assets/screenshots/00-landing-hero-retina.png"),
];
const foundLogo = emblemCandidates.find((c) => fs.existsSync(c));
if (foundLogo) fs.copyFileSync(foundLogo, path.resolve("public/brand/logo.png"));

fs.writeFileSync("src/live-layout.json", JSON.stringify(layout, null, 2) + "\n");
console.log("Captured live 1920x1080 @2x screens + layout boxes:", Object.keys(layout));
await b.close();
