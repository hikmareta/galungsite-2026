import { chromium } from "@playwright/test";

const webUrl = process.env.WEB_BASE_URL ?? "http://localhost:3000";
const cmsUrl = process.env.CMS_BASE_URL ?? "http://localhost:3001";
const targets = [
  { name: "web-home", url: `${webUrl}/` },
  { name: "web-articles", url: `${webUrl}/articles` },
  { name: "cms-login", url: `${cmsUrl}/login` },
];
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];

try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport });
    await context.addInitScript(() => {
      globalThis.__galungVitals = { lcp: null, cls: 0, inp: 0 };
      if (PerformanceObserver.supportedEntryTypes.includes("largest-contentful-paint")) {
        new PerformanceObserver((list) => {
          const entry = list.getEntries().at(-1);
          if (entry) globalThis.__galungVitals.lcp = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }
      if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) globalThis.__galungVitals.cls += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      }
      if (PerformanceObserver.supportedEntryTypes.includes("event")) {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.interactionId)
              globalThis.__galungVitals.inp = Math.max(
                globalThis.__galungVitals.inp,
                entry.duration,
              );
          }
        }).observe({ type: "event", buffered: true, durationThreshold: 16 });
      }
    });

    for (const target of targets) {
      const page = await context.newPage();
      let status = null;
      let error = null;
      try {
        const response = await page.goto(target.url, {
          waitUntil: "networkidle",
          timeout: 60_000,
        });
        status = response?.status() ?? null;
        await page.waitForTimeout(250);
        if (target.name === "web-home") {
          const menu = page.getByRole("button", { name: /Buka navigasi|Open navigation/ });
          if (await menu.isVisible().catch(() => false)) await menu.click();
        }
        if (target.name === "cms-login") {
          await page
            .getByLabel("Email")
            .click()
            .catch(() => {});
          await page.keyboard.press("Tab").catch(() => {});
        }
        await page.waitForTimeout(100);
        const metrics = await page.evaluate(() => ({
          ...globalThis.__galungVitals,
          navigation: performance.getEntriesByType("navigation").at(-1)?.toJSON(),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          bodyText: document.body.innerText.slice(0, 120),
        }));
        results.push({ viewport: viewport.name, target: target.name, status, ...metrics });
      } catch (caught) {
        error = String(caught);
        results.push({ viewport: viewport.name, target: target.name, status, error });
      } finally {
        await page.close();
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify(results, null, 2));
