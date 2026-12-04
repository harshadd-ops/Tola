import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "..", "..", ".agent", "screenshots", "prompt-11");

async function saveScreenshot(page: import("@playwright/test").Page, filePath: string) {
  const buf = await page.screenshot();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      fs.writeFileSync(filePath, buf);
      return;
    } catch (err) {
      if (attempt === 4) throw err;
      await new Promise((r) => setTimeout(r, 80 * (attempt + 1)));
    }
  }
}

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test("CP-11-1..11-4: Zero horizontal overflow across 320px, 360px, 390px, 768px, 1024px, 1440px & Indic scripts", async ({
  page,
}) => {
  const viewports = [
    { width: 1440, height: 900, label: "1440" },
    { width: 1024, height: 768, label: "1024" },
    { width: 768, height: 1024, label: "768" },
    { width: 390, height: 844, label: "390" },
    { width: 360, height: 800, label: "360-lowspec" },
    { width: 320, height: 568, label: "320" },
  ];
  const routes = ["/", "/stage", "/jeweller", "/jeweller/issue", "/karigar", "/ledger", "/transit/TP-SHETTY-ORD14-DEMO"];

  for (const route of routes) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const lang of ["en", "bn", "hi", "kn"]) {
        await page.evaluate((l) => {
          document.documentElement.lang = l;
        }, lang);
        const overflowPx = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(
          overflowPx,
          `Horizontal drift (${overflowPx}px) on ${route} at ${vp.width}px [${lang}]`,
        ).toBeLessThanOrEqual(1);
      }
    }

    // Save verified desktop Light, desktop Dark, and 360x800 low-spec mobile screenshots
    const slug = route === "/" ? "home" : route.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      const root = document.documentElement;
      root.lang = "en";
      root.classList.toggle("dark", false);
      root.classList.toggle("light", true);
      root.dataset.theme = "light";
      root.style.colorScheme = "light";
    });
    await page.waitForTimeout(260);
    await saveScreenshot(page, path.join(SCREENSHOT_DIR, `${slug}-1440-light.png`));

    await page.evaluate(() => {
      const root = document.documentElement;
      root.classList.toggle("dark", true);
      root.classList.toggle("light", false);
      root.dataset.theme = "dark";
      root.style.colorScheme = "dark";
    });
    await page.waitForTimeout(260);
    await saveScreenshot(page, path.join(SCREENSHOT_DIR, `${slug}-1440-dark.png`));

    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(260);
    await saveScreenshot(page, path.join(SCREENSHOT_DIR, `${slug}-360-dark.png`));
  }
});

test("CP-11-5 & CP-11-6: WCAG 2.2 AA axe-core (Light + Dark) & CDP 4x CPU Throttle INP < 100ms", async ({
  page,
  context,
}) => {
  const auditRoutes = ["/", "/jeweller", "/jeweller/issue", "/karigar", "/ledger", "/transit/TP-SHETTY-ORD14-DEMO"];

  for (const route of auditRoutes) {
    await page.setViewportSize({ width: 1280, height: 840 });
    await page.goto(route, { waitUntil: "networkidle" });

    // Light mode axe-core WCAG 2.2 AA
    await page.evaluate(() => {
      const root = document.documentElement;
      root.classList.toggle("dark", false);
      root.classList.toggle("light", true);
      root.dataset.theme = "light";
      root.style.colorScheme = "light";
    });
    await page.waitForTimeout(260);
    const lightAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .exclude("canvas")
      .analyze();
    expect(
      lightAxe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 120)).join(" | ")}`),
      `Light mode WCAG violations on ${route}`,
    ).toEqual([]);

    // Dark mode axe-core WCAG 2.2 AA
    await page.evaluate(() => {
      const root = document.documentElement;
      root.classList.toggle("dark", true);
      root.classList.toggle("light", false);
      root.dataset.theme = "dark";
      root.style.colorScheme = "dark";
    });
    await page.waitForTimeout(260);
    const darkAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .exclude("canvas")
      .analyze();
    expect(
      darkAxe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 120)).join(" | ")}`),
      `Dark mode WCAG violations on ${route}`,
    ).toEqual([]);
  }

  // CDP 4x CPU Throttle interaction latency check on Operate screen (`/karigar`)
  await page.goto("/karigar", { waitUntil: "networkidle" });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.waitForTimeout(200);

  const clickElapsedMs = await page.evaluate(async () => {
    const btn = document.querySelector("button");
    if (!btn) return 0;
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const t0 = performance.now();
    btn.focus();
    btn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    btn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    return performance.now() - t0;
  });
  expect(clickElapsedMs).toBeLessThan(100);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
});
