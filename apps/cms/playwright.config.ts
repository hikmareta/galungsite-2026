import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./test/e2e",
  reporter: "list",
  timeout: 30_000,
  workers: 1,
  use: {
    baseURL: process.env.CMS_BASE_URL ?? "http://localhost:3001",
    ...devices["iPhone 13"],
    browserName: "chromium",
    channel: "msedge",
    screenshot: "only-on-failure",
  },
});
