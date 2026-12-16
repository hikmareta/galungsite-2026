import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLocalEnv } from "./load-local-env.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const node = process.execPath;
const environment = {
  ...(await loadLocalEnv()),
  CMS_BASE_URL: process.env.CMS_BASE_URL ?? "http://localhost:3001",
  WEB_BASE_URL: process.env.WEB_BASE_URL ?? "http://localhost:3000",
  NEXT_PUBLIC_WEB_URL: process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000",
  NEXT_PUBLIC_CMS_URL: process.env.NEXT_PUBLIC_CMS_URL ?? "http://localhost:3001",
  WEB_REVALIDATION_SECRET:
    process.env.WEB_REVALIDATION_SECRET ?? "phase7-local-e2e-revalidation-secret-change-me-123456",
};
const nextCommand = process.env.PHASE7_E2E_SERVER === "production" ? "start" : "dev";

if (!environment.DATABASE_URL || !environment.ADMIN_EMAIL || !environment.ADMIN_PASSWORD)
  throw new Error("DATABASE_URL, ADMIN_EMAIL, and ADMIN_PASSWORD are required.");

const cmsDirectory = resolve(root, "apps/cms");
const webDirectory = resolve(root, "apps/web");
const children = [];

function start(label, entry, args, cwd) {
  const child = spawn(node, [entry, ...args], {
    cwd,
    env: environment,
    stdio: "inherit",
    windowsHide: true,
  });
  children.push({ label, child });
  return child;
}

async function waitFor(url, label) {
  const deadline = Date.now() + 120_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      if (response.status < 500) return;
      lastError = new Error(`${label} returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 1_000));
  }
  throw new Error(`${label} did not become ready: ${String(lastError)}`);
}

try {
  start(
    "CMS",
    resolve(cmsDirectory, "node_modules/next/dist/bin/next"),
    [nextCommand, "-p", "3001"],
    cmsDirectory,
  );
  start(
    "Website",
    resolve(webDirectory, "node_modules/next/dist/bin/next"),
    [nextCommand, "-p", "3000"],
    webDirectory,
  );
  await Promise.all([
    waitFor(`${environment.CMS_BASE_URL}/login`, "CMS"),
    waitFor(`${environment.WEB_BASE_URL}/robots.txt`, "Website"),
  ]);
  const playwright = spawn(
    node,
    [
      resolve(cmsDirectory, "node_modules/@playwright/test/cli.js"),
      "test",
      "test/e2e/phase7-localization.spec.ts",
    ],
    { cwd: cmsDirectory, env: environment, stdio: "inherit", windowsHide: true },
  );
  const exitCode = await new Promise((resolveExit) => {
    playwright.once("error", () => resolveExit(1));
    playwright.once("exit", (code) => resolveExit(code ?? 1));
  });
  process.exitCode = exitCode;
} finally {
  for (const { child } of children.reverse()) {
    if (child.exitCode === null) child.kill();
  }
}
