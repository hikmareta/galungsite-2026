import { chromium } from "@playwright/test";
import { loadLocalEnv } from "../../../scripts/load-local-env.mjs";

const environment = await loadLocalEnv();
const cmsUrl = environment.CMS_BASE_URL ?? "http://localhost:3001";
const suffix = `phase9-${Date.now()}`;
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ baseURL: cmsUrl });
const page = await context.newPage();
let productId;

try {
  const login = await page.request.post("/api/auth/login", {
    data: { email: environment.ADMIN_EMAIL, password: environment.ADMIN_PASSWORD },
  });
  if (login.status() !== 200) throw new Error(`Login failed: ${login.status()}`);

  const csrfProbe = await fetch(`${cmsUrl}/api/products`, {
    method: "POST",
    headers: {
      Origin: "https://evil.example",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      key: `${suffix}-csrf`,
      status: "DRAFT",
      featuredImageId: null,
      translations: [
        {
          locale: "id",
          title: "CSRF probe",
          slug: `${suffix}-csrf`,
          description: "Phase 9 smoke",
          features: ["Feature"],
          howItWorks: ["Step"],
          useCases: ["School"],
        },
      ],
    }),
  });
  if (csrfProbe.status !== 403) throw new Error(`CSRF probe was not blocked: ${csrfProbe.status}`);

  const created = await page.request.post("/api/products", {
    data: {
      key: suffix,
      status: "DRAFT",
      featuredImageId: null,
      translations: [
        {
          locale: "id",
          title: suffix,
          slug: suffix,
          description: "Phase 9 smoke",
          features: ["Feature"],
          howItWorks: ["Step"],
          useCases: ["School"],
        },
      ],
    },
  });
  const createdBody = await created.json();
  if (created.status() !== 201)
    throw new Error(`Create failed: ${created.status()} ${JSON.stringify(createdBody)}`);
  productId = createdBody.product.id;

  const startedAt = performance.now();
  const deleted = await page.request.delete(`/api/products?id=${productId}`, {
    timeout: 30_000,
  });
  const durationMs = Math.round(performance.now() - startedAt);
  console.log(
    JSON.stringify({
      login: login.status(),
      csrfBlocked: csrfProbe.status,
      create: created.status(),
      delete: deleted.status(),
      durationMs,
    }),
  );
  if (deleted.status() !== 200) throw new Error(`Delete failed: ${deleted.status()}`);
} finally {
  if (productId)
    await page.request.delete(`/api/products?id=${productId}`, { timeout: 10_000 }).catch(() => {});
  await context.close();
  await browser.close();
}
