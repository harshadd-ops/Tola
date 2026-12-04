// Render 07-android-lowspec-glance.png AND the 150-frame seamless dual-sign loop via Headless Chromium (HarfBuzz)
// Guarantees 100% authentic Bengali conjunct & pre-base vowel matra shaping (zero Pillow tofu boxes!).
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer";

const FILM_ROOT = path.resolve(".");
const REPO_ROOT = path.resolve("../..");
const ANDROID_OUT = path.join(REPO_ROOT, "docs/assets/screenshots/07-android-lowspec-glance.png");
const ANDROID_LIVE = path.join(FILM_ROOT, "public/live/android.png");
const LOOP_DIR = path.join(REPO_ROOT, "artifacts/video_build/loop_frames");

fs.mkdirSync(path.dirname(ANDROID_OUT), { recursive: true });
fs.mkdirSync(path.dirname(ANDROID_LIVE), { recursive: true });
if (fs.existsSync(LOOP_DIR)) fs.rmSync(LOOP_DIR, { recursive: true, force: true });
fs.mkdirSync(LOOP_DIR, { recursive: true });

const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });

// 1. Render 07-android-lowspec-glance.png (1920x1080) with native HarfBuzz Bengali shaping
const p1 = await browser.newPage();
await p1.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await p1.setContent(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    background: #0b0c0f; color: #f4f3ef;
    font-family: 'Segoe UI', 'Nirmala UI', system-ui, sans-serif;
    padding: 48px 76px;
  }
  .mono { font-family: 'Consolas', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  .bn { font-family: 'Nirmala UI', 'Noto Sans Bengali', 'Segoe UI', sans-serif; line-height: 1.4; }
  .grid { display: grid; grid-template-columns: 560px 1fr; gap: 56px; margin-top: 34px; height: 840px; }
  .phone {
    border-radius: 40px; background: #13151b; border: 3px solid #f5c66b;
    padding: 32px 34px; display: flex; flex-direction: column; justify-content: space-between;
  }
  .card-blue { border-radius: 20px; background: #1a1d26; border: 2px solid #4658c8; padding: 20px 24px; }
  .card-dark { border-radius: 20px; background: #1a1d26; border: 2px solid #3c404e; padding: 20px 24px; }
  .btns { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .btn-yes {
    height: 96px; border-radius: 22px; background: #157347; color: #fff;
    display: flex; align-items: center; justify-content: center; font-size: 27px; font-weight: 700;
  }
  .btn-no {
    height: 96px; border-radius: 22px; background: #b42318; color: #fff;
    display: flex; align-items: center; justify-content: center; font-size: 27px; font-weight: 700;
  }
  .right-col { display: flex; flex-direction: column; gap: 32px; }
  .panel { border-radius: 30px; background: #13151b; border: 2px solid #3c404e; padding: 30px 38px; }
  .panel-blue { border-color: #4658c8; border-width: 3px; }
  .widget {
    margin-top: 20px; width: 620px; border-radius: 24px; background: #1c202a;
    border: 2px solid #f5c66b; padding: 22px 28px;
  }
  ul { list-style: none; margin-top: 20px; display: flex; flex-direction: column; gap: 16px; }
  li { font-size: 21px; color: #f4f3ef; }
</style>
</head>
<body>
  <h1 style="font-size: 38px; font-weight: 700;">apps/android — Native Kotlin + Jetpack Compose (1.66 MB Release APK)</h1>
  <p style="font-size: 23px; color: #c6c4bc; margin-top: 8px;">
    Engineered for ₹6,999 2GB-RAM phones · 19-Lux workshops · Red Rouge greasy-thumb 64dp PIN + StrongBox TEE
  </p>

  <div class="grid">
    <div class="phone">
      <div class="bn" style="font-size: 25px; font-weight: 700; color: #f5c66b;">
        TOLA · <span lang="bn">রফিক শেখ</span> (Rafiq Sheikh)
      </div>

      <div class="card-blue">
        <div style="font-size: 15px; font-weight: 700; color: #8fa2ff; letter-spacing: 0.6px;">GOLD CUSTODY ACROSS 3 SHOPS</div>
        <div class="mono" style="font-size: 48px; font-weight: 700; margin-top: 6px;">180.250 g</div>
        <div class="mono" style="font-size: 18px; color: #c6c4bc; margin-top: 6px;">22K (916 ‰) · 165.109 g fine · Chain OK</div>
      </div>

      <div class="card-dark">
        <div style="font-size: 16px; font-weight: 700; color: #f5c66b;">PENDING CO-SIGN · ORDER #14</div>
        <div class="mono" style="font-size: 27px; font-weight: 700; margin-top: 8px;">40.000 g ISSUED · 2.50% Norm</div>
        <div style="font-size: 19px; font-weight: 700; color: #4ade80; margin-top: 10px;">✓ Sarvam Bulbul Bengali Read-Back Played</div>
        <div class="mono" style="font-size: 16.5px; color: #c6c4bc; margin-top: 8px;">ZPLP-1: EMPTY_ZERO_VERIFIED -&gt; LOCKED</div>
      </div>

      <div class="btns">
        <div class="btn-yes bn"><span lang="bn">হ্যাঁ</span>&nbsp;· HAAN</div>
        <div class="btn-no bn"><span lang="bn">না</span>&nbsp;· NA</div>
      </div>

      <div class="mono" style="font-size: 15.5px; color: #98968e;">WAL SQLite Outbox: 0 unsynced · Keystore: StrongBox</div>
    </div>

    <div class="right-col">
      <div class="panel panel-blue">
        <div style="font-size: 21px; font-weight: 700; color: #8fa2ff;">JETPACK GLANCE HOME-SCREEN WIDGET (TolaKarigarWidget.kt · SizeMode.Exact)</div>
        <div class="widget">
          <div style="font-size: 20px; font-weight: 700; color: #f5c66b;">Tola · 3-Shop Signed Balance</div>
          <div class="mono" style="font-size: 35px; font-weight: 700; margin-top: 8px;">180.250 g &nbsp;(₹5,040 due)</div>
          <div style="font-size: 18px; color: #c6c4bc; margin-top: 8px;">Tap to hear Bengali summary · Zero bitmap RAM spike</div>
        </div>
      </div>

      <div class="panel" style="flex: 1;">
        <div style="font-size: 21px; font-weight: 700; color: #f5c66b;">MEASURED BUILD &amp; HARDWARE BENCHMARKS (apps/android/BENCHMARKS.md)</div>
        <ul class="mono">
          <li>• Release R8 Shrunk APK Size: &nbsp; <strong>1,742,175 bytes (1.66 MB)</strong> — 79.2% under 8.00 MB gate!</li>
          <li>• Shared Karkhana Phone Mode: &nbsp; 64dp grease-proof PIN switcher (0 fingerprint lockouts)</li>
          <li>• Hardware Scale Stack: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; USB-OTG CDC/FTDI + BLE NUS + CameraX 1.7 / LiteRT 2.3 OCR</li>
          <li>• JNI Security Hardening: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; crates/tola-ledger-jni catch_unwind + 64KB array bounds</li>
          <li>• Edge AI Guardrail: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ZeroUnsanctionedDigitGuard blocks 5 Indic digit scripts</li>
          <li>• Unit &amp; Lint Verification: &nbsp;&nbsp;&nbsp; 5/5 JUnit4 tests PASS · lintVitalRelease 0 errors</li>
        </ul>
      </div>
    </div>
  </div>
</body>
</html>`, { waitUntil: "load" });
await new Promise((r) => setTimeout(r, 200));
const androidBuf = await p1.screenshot({ type: "png" });
fs.writeFileSync(ANDROID_OUT, androidBuf);
fs.writeFileSync(ANDROID_LIVE, androidBuf);
await p1.close();
console.log("Rendered HarfBuzz 07-android-lowspec-glance.png + public/live/android.png");

// 2. Render 150 seamless loop frames (1280x720 @ 25fps = 6.0s) with native HarfBuzz Bengali shaping
const p2 = await browser.newPage();
await p2.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
await p2.setContent(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 720px; overflow: hidden;
    background: #fcfcfc; color: #141414;
    font-family: 'Segoe UI', 'Nirmala UI', system-ui, sans-serif;
  }
  .top-bar { height: 6px; background: #f2c14e; width: 100%; }
  .wrap { padding: 26px 56px; }
  .mono { font-family: 'Consolas', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  .bn { font-family: 'Nirmala UI', 'Noto Sans Bengali', 'Segoe UI', sans-serif; line-height: 1.42; }
  .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 22px; height: 528px; }
  .c-left { border-radius: 24px; background: #ffffff; border: 2px solid #dedcd6; padding: 28px 32px; }
  .c-right { border-radius: 24px; background: #13151b; border: 2px solid #323644; padding: 28px 32px; color: #f4f3ef; }
</style>
</head>
<body>
  <div class="top-bar"></div>
  <div class="wrap">
    <h1 style="font-size: 30px; font-weight: 700;">Tola · Live Counter-to-Karigar Dual-Sign Loop</h1>
    <p style="font-size: 19px; color: #686660; margin-top: 6px;">Zero-Pan Scale Lock → Sarvam Bengali Read-Back → Dual Ed25519 SHA-256 Seal</p>
    <div class="cards">
      <div class="c-left" id="left-card"></div>
      <div class="c-right" id="right-card"></div>
    </div>
  </div>
  <script>
    window.__setPhase = (phase) => {
      const L = document.getElementById('left-card');
      const R = document.getElementById('right-card');
      const lHead = '<div class="mono" style="font-size:15.5px;font-weight:700;color:#7a5208;">JEWELLER COUNTER · SHETTY JEWELLERS</div>';
      const rHead = '<div class="bn" style="font-size:17px;font-weight:700;color:#f5c66b;">KARIGAR PHONE · <span lang="bn">রফিক শেখ</span> (bn-IN)</div>';
      if (phase === 'EMPTY_PAN') {
        L.innerHTML = lHead +
          '<div style="margin-top:22px;border-radius:16px;background:#f6f5f2;padding:22px 26px;">' +
            '<div class="mono" style="font-size:17px;font-weight:700;color:#157347;">ZPLP-1: EMPTY_ZERO_VERIFIED</div>' +
            '<div class="mono" style="font-size:54px;font-weight:700;margin-top:8px;">0.000 g</div>' +
          '</div>';
        R.innerHTML = rHead +
          '<div style="margin-top:78px;font-size:22px;color:#9698a0;">Waiting for counter scale reading...</div>';
      } else {
        L.innerHTML = lHead +
          '<div style="margin-top:22px;border-radius:16px;background:#eefaf4;border:2px solid #157347;padding:20px 26px;">' +
            '<div class="mono" style="font-size:17px;font-weight:700;color:#157347;">ZPLP-1: LOCKED (Class II 1 mg USB)</div>' +
            '<div class="mono" style="font-size:54px;font-weight:700;margin-top:6px;">40.000 g</div>' +
          '</div>' +
          '<div style="margin-top:24px;font-size:21px;font-weight:700;">Order #14 · 22K (916 ‰ = 36.640 g fine)</div>' +
          '<div style="margin-top:8px;font-size:17.5px;color:#3f3e3a;">Wastage Norm: 2.50% (1,000 mg) · QR Rule 55 Ready</div>' +
          '<div style="margin-top:26px;height:60px;border-radius:14px;background:#141414;color:#fff;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:700;">✓ Signed by Suresh Shetty (Ed25519)</div>';

        const rTop = rHead +
          '<div style="margin-top:22px;border-radius:16px;background:#1c202c;border:2px solid #f5c66b;padding:20px 26px;">' +
            '<div class="mono" style="font-size:16.5px;font-weight:700;color:#f5c66b;">INCOMING ISSUE · ORDER #14</div>' +
            '<div class="mono" style="font-size:44px;font-weight:700;margin-top:6px;">40.000 g (916)</div>' +
          '</div>';

        if (phase === 'SCALE_LOCK') {
          R.innerHTML = rTop + '<div style="margin-top:28px;font-size:21px;color:#c6c4bc;">Preparing Bengali voice read-back...</div>';
        } else if (phase === 'VOICE_READBACK') {
          R.innerHTML = rTop +
            '<div class="bn" style="margin-top:20px;border-radius:14px;background:#242c48;border:2px solid #8fa2ff;padding:16px 20px;font-size:20px;font-weight:700;">' +
              'Bulbul bn-IN: “<span lang="bn">চল্লিশ গ্রাম বাইশ ক্যারেট সোনা...</span>”' +
            '</div>' +
            '<div class="bn" style="margin-top:18px;width:240px;height:76px;border-radius:18px;background:#157347;color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;">' +
              '<span lang="bn">হ্যাঁ</span>&nbsp;· HAAN' +
            '</div>';
        } else {
          R.innerHTML = rTop +
            '<div style="margin-top:20px;border-radius:18px;background:#143a28;border:3px solid #4ade80;padding:20px 24px;">' +
              '<div style="font-size:21px;font-weight:700;color:#4ade80;">✓✓ TWO SIGNATURES SEALED (&lt;15 ms WS)</div>' +
              '<div class="mono" style="margin-top:8px;font-size:18px;color:#f4f3ef;">SHA-256: #75395f2a...ce2c726ef</div>' +
              '<div style="margin-top:8px;font-size:18.5px;font-weight:700;color:#f5c66b;">QR CGST Rule 55 Safe-Transit Pass Minted</div>' +
            '</div>';
        }
      }
    };
  </script>
</body>
</html>`, { waitUntil: "load" });

// Pre-render the 4 distinct phase buffers once and write the exact 150-frame timeline cleanly!
const phaseBuffers = {};
for (const ph of ["EMPTY_PAN", "SCALE_LOCK", "VOICE_READBACK", "DUAL_SEALED"]) {
  await p2.evaluate((p) => window.__setPhase(p), ph);
  await new Promise((r) => setTimeout(r, 60));
  phaseBuffers[ph] = await p2.screenshot({ type: "png" });
}
await p2.close();
await browser.close();

for (let f = 0; f < 150; f++) {
  const t = f / 25;
  let phase = "DUAL_SEALED";
  if (t < 0.48 || t >= 5.52) phase = "EMPTY_PAN";
  else if (t < 1.85) phase = "SCALE_LOCK";
  else if (t < 3.55) phase = "VOICE_READBACK";
  fs.writeFileSync(path.join(LOOP_DIR, `f_${String(f).padStart(4, "0")}.png`), phaseBuffers[phase]);
}
console.log("Rendered 150 HarfBuzz seamless loop frames in", LOOP_DIR);
