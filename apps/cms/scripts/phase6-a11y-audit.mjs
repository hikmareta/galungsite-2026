import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";

const webUrl = process.env.PHASE6_WEB_URL ?? "http://localhost:3000";
const cmsUrl = process.env.PHASE6_CMS_URL ?? "http://localhost:3001";
const targets = [
  { label: "Public design review", url: `${webUrl}/design-review` },
  { label: "Public contact", url: `${webUrl}/id/contact` },
  { label: "CMS dashboard fixture", url: `${cmsUrl}/design-review?screen=dashboard` },
  { label: "CMS Page Editor fixture", url: `${cmsUrl}/design-review?screen=page-editor` },
  {
    label: "CMS section picker dialog",
    url: `${cmsUrl}/design-review?screen=page-editor`,
    prepare: (page) => page.getByRole("button", { name: "Tambah section" }).click(),
  },
  { label: "CMS Media Library fixture", url: `${cmsUrl}/design-review?screen=media` },
  {
    label: "CMS upload dialog",
    url: `${cmsUrl}/design-review?screen=media`,
    prepare: (page) => page.getByRole("button", { name: "Upload media" }).click(),
  },
];
const viewports = [
  { label: "desktop", width: 1440, height: 900 },
  { label: "mobile", width: 390, height: 844 },
];
const browser = await chromium.launch({ headless: true });
const failures = [];

try {
  for (const target of targets) {
    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      });
      const page = await context.newPage();
      const label = `${target.label} (${viewport.label})`;
      const response = await page.goto(target.url, { waitUntil: "networkidle" });
      if (!response?.ok()) {
        failures.push(`${label}: HTTP ${response?.status() ?? "no response"}`);
        await context.close();
        continue;
      }
      if (target.prepare) await target.prepare(page);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      console.log(
        `${result.violations.length ? "FAIL" : "PASS"} ${label}: ${result.violations.length} violations, ${result.incomplete.length} manual review items`,
      );
      for (const violation of result.violations) {
        failures.push(
          `${label}: ${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`,
        );
        for (const node of violation.nodes) {
          console.error(`  ${node.target.join(", ")}: ${node.failureSummary}`);
        }
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`Accessibility audit failed with ${failures.length} issue(s).`);
  process.exitCode = 1;
} else {
  console.log(
    `PASS: ${targets.length * viewports.length} representative page states have no automated WCAG 2.2 AA violations.`,
  );
}
