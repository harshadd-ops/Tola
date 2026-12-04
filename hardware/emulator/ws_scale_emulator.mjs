#!/usr/bin/env node
/**
 * Tola Deterministic WebSocket / Stdout Balance Emulator (`ws_scale_emulator.mjs`)
 * Replays realistic Class II 1mg load-cell curves across Essae, Mettler MT-SICS,
 * Sartorius SBI, Citizen (reversed LF CR), and Tola ESP32-S3 Bench Rig v2 frames
 * for automated Playwright E2E tests and Bangalore Palace stage demonstrations.
 *
 * Usage:
 *   node hardware/emulator/ws_scale_emulator.mjs --scenario normal_40g_issue --once
 */

const SCENARIOS = {
  normal_40g_issue: [
    "ST,GS,+   0.000 g\r\n",
    "ST,GS,+   0.000 g\r\n",
    "ST,GS,+   0.000 g\r\n",
    "US,GS,+  19.250 g\r\n",
    "US,GS,+  39.991 g\r\n",
    ...Array(8).fill("ST,GS,+  40.000 g\r\n"),
  ],
  return_38_120g_mettler_sics: [
    "S S      0.000 g\r\n",
    "S S      0.000 g\r\n",
    "S S      0.000 g\r\n",
    "S D     38.095 g\r\n",
    ...Array(8).fill("S S     38.120 g\r\n"),
  ],
  citizen_reversed_lf_cr: [
    "S +    0.000 g\n\r",
    "S +    0.000 g\n\r",
    "S +    0.000 g\n\r",
    ...Array(8).fill("S +   40.000 g\n\r"),
  ],
  tare_fraud_attempt: [
    "ST,NT,+  39.800 g\r\n",
  ],
  carat_unit_mistake: [
    "ST,GS,+ 200.000 ct\r\n",
  ],
};

const args = process.argv.slice(2);
const scenarioIdx = args.indexOf("--scenario");
const scenarioName = scenarioIdx >= 0 ? args[scenarioIdx + 1] : "normal_40g_issue";
const frames = SCENARIOS[scenarioName];

if (!frames) {
  console.error(`Unknown scenario: ${scenarioName}. Available: ${Object.keys(SCENARIOS).join(", ")}`);
  process.exit(1);
}

for (const frame of frames) {
  process.stdout.write(JSON.stringify({ scenario: scenarioName, raw_frame: frame }) + "\n");
}
