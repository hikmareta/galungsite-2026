import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { loadLocalEnv } from "../../../scripts/load-local-env.mjs";

const environment = await loadLocalEnv();
const webUrl = environment.WEB_BASE_URL ?? "http://localhost:3000";
const cmsUrl = environment.CMS_BASE_URL ?? "http://localhost:3001";
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];
const publicPaths = ["/", "/articles", "/products", "/portfolio", "/contact"];
const cmsPaths = ["/dashboard", "/pages", "/articles", "/media"];
const failures = [];
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function audit(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  console.log(
    `${result.violations.length ? "FAIL" : "PASS"} ${label}: ${result.violations.length} violations`,
  );
  for (const violation of result.violations) {
    failures.push(
      `${label}: ${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`,
    );
    for (const node of violation.nodes)
      console.error(`  ${node.target.join(", ")}: ${node.failureSummary}`);
  }
}

try {
  for (const viewport of viewports) {
    const publicContext = await browser.newContext({ viewport });
    for (const path of publicPaths) {
      const page = await publicContext.newPage();
      const response = await page.goto(`${webUrl}${path}`, {
        waitUntil: "networkidle",
        timeout: 60_000,
      });
      if (!response?.ok()) {
        failures.push(`public ${viewport.name} ${path}: HTTP ${response?.status() ?? "none"}`);
      } else {
        await audit(page, `public ${path} (${viewport.name})`);
      }
      await page.close();
    }
    await publicContext.close();

    const cmsContext = await browser.newContext({ viewport });
    const cmsPage = await cmsContext.newPage();
    const login = await cmsPage.goto(`${cmsUrl}/login`, {
      waitUntil: "networkidle",
      timeout: 60_000,
    });
    if (!login?.ok()) throw new Error(`CMS login unavailable: ${login?.status() ?? "none"}`);
    await cmsPage.getByLabel("Email").fill(environment.ADMIN_EMAIL);
    await cmsPage.getByLabel("Password").fill(environment.ADMIN_PASSWORD);
    await cmsPage.getByRole("button", { name: "Masuk" }).click();
    await cmsPage.waitForURL(`${cmsUrl}/dashboard`, { timeout: 60_000 });
    for (const path of cmsPaths) {
      await cmsPage.goto(`${cmsUrl}${path}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await cmsPage.getByRole("heading").first().waitFor({ state: "visible", timeout: 60_000 });
      await audit(cmsPage, `cms ${path} (${viewport.name})`);
    }
    await cmsContext.close();
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`Accessibility audit failed with ${failures.length} issue(s).`);
  process.exitCode = 1;
} else {
  console.log(
    "PASS: representative public and authenticated CMS states meet automated WCAG 2.2 AA audit.",
  );
}
