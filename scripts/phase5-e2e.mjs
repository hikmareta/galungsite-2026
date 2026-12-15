import { spawn, spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createConnection } from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const node = process.execPath;
const environment = { ...process.env };
const useRealServices = environment.PHASE5_USE_REAL_SERVICES === "true";
const cmsPort = Number.parseInt(environment.PHASE5_CMS_PORT ?? "3001", 10);
const webPort = Number.parseInt(environment.PHASE5_WEB_PORT ?? "3000", 10);
const nextMode = environment.PHASE5_NEXT_MODE === "start" ? "start" : "dev";

for (const envPath of [resolve(root, ".env"), resolve(root, "packages/database/.env")]) {
  try {
    const contents = await readFile(envPath, "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match || environment[match[1]] !== undefined) continue;
      const raw = match[2];
      environment[match[1]] =
        (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))
          ? raw.slice(1, -1)
          : raw;
    }
  } catch {
    // Environment may be supplied by the caller instead of local dotenv files.
  }
}

if (!environment.DATABASE_URL) {
  console.error("DATABASE_URL is required for the Phase 5 E2E fixture database.");
  process.exit(1);
}
if (
  useRealServices &&
  (!environment.SUPABASE_URL || !environment.SUPABASE_SECRET_KEY)
) {
  console.error(
    "Real-service E2E needs SUPABASE_URL and SUPABASE_SECRET_KEY.",
  );
  process.exit(1);
}

const cmsDirectory = resolve(root, "apps/cms");
const webDirectory = resolve(root, "apps/web");
environment.DATABASE_POOL_MAX ??= "2";
environment.SUPABASE_PUBLIC_MEDIA_BUCKET ??= "public-media";
environment.SUPABASE_PRIVATE_MEDIA_BUCKET ??= "private-media";
environment.CMS_BASE_URL = `http://localhost:${cmsPort}`;
environment.WEB_BASE_URL = `http://localhost:${webPort}`;
if (!useRealServices) {
  environment.SUPABASE_URL = "http://127.0.0.1:4000";
  environment.SUPABASE_SECRET_KEY = "phase5-test-storage-key";
  environment.CLAMAV_HOST = "127.0.0.1";
  environment.CLAMAV_PORT = "3310";
}
if (environment.CLAMAV_HOST && !environment.CLAMAV_PORT) environment.CLAMAV_PORT = "3310";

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

async function assertPortFree(port) {
  await new Promise((resolvePort, rejectPort) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      rejectPort(new Error(`Port ${port} is already occupied; stop its service before E2E.`));
    });
    socket.once("error", (error) => {
      if (error.code === "ECONNREFUSED") resolvePort();
      else rejectPort(error);
    });
  });
}

try {
  const ports = useRealServices
    ? [webPort, cmsPort]
    : [webPort, cmsPort, 3310, 3311, 4000];
  await Promise.all(ports.map(assertPortFree));
  if (!useRealServices) {
    start(
      "Storage mock",
      resolve(cmsDirectory, "test/e2e/storage-mock-server.mjs"),
      [],
      cmsDirectory,
    );
    start(
      "ClamAV",
      resolve(cmsDirectory, "test/e2e/clamav-mock-server.mjs"),
      [],
      cmsDirectory,
    );
  }
  const cms = start(
    "CMS",
    resolve(cmsDirectory, "node_modules/next/dist/bin/next"),
    [nextMode, "-p", String(cmsPort)],
    cmsDirectory,
  );
  const web = start(
    "Website",
    resolve(webDirectory, "node_modules/next/dist/bin/next"),
    [nextMode, "-p", String(webPort)],
    webDirectory,
  );

  for (const { label, child } of children) {
    child.once("exit", (code) => {
      if (code !== null && code !== 0)
        console.error(`${label} process exited with code ${code}.`);
    });
  }

  const dependencies = [
    waitFor(`http://127.0.0.1:${cmsPort}/login`, "CMS"),
    waitFor(`http://127.0.0.1:${webPort}/`, "Website"),
  ];
  if (!useRealServices) {
    dependencies.push(waitFor("http://127.0.0.1:4000/health", "Storage mock"));
    dependencies.push(waitFor("http://127.0.0.1:3311/health", "ClamAV mock"));
  }
  await Promise.all(dependencies);
  const failedChild = children.find(({ child }) => child.exitCode !== null && child.exitCode !== 0);
  if (failedChild) throw new Error(`${failedChild.label} exited before the E2E test started.`);

  const playwright = start(
    "Playwright",
    resolve(cmsDirectory, "node_modules/@playwright/test/cli.js"),
    ["test", "test/e2e/phase5-editorial.spec.ts"],
    cmsDirectory,
  );
  const exitCode = await new Promise((resolveExit) => {
    playwright.once("error", () => resolveExit(1));
    playwright.once("exit", (code) => resolveExit(code ?? 1));
  });
  process.exitCode = exitCode;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  for (const { child } of children.reverse()) {
    if (child.exitCode !== null) continue;
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      child.kill();
    }
  }
}
