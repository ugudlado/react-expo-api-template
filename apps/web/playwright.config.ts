import { defineConfig } from "@playwright/test";

const apiBaseUrl =
  process.env.API_BASE_URL ??
  `http://127.0.0.1:${process.env.API_PORT ?? "3000"}`;

export default defineConfig({
  testDir: "./e2e",
  snapshotPathTemplate: "{snapshotDir}/{testFilePath}-snapshots/{arg}{ext}",
  webServer: {
    command: "node_modules/.bin/vite --host 127.0.0.1",
    env: { VITE_API_BASE_URL: apiBaseUrl },
    url: "http://127.0.0.1:5173",
    reuseExistingServer: !process.env.CI
  },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5173",
    screenshot: "only-on-failure"
  },
  expect: {
    toHaveScreenshot: {
      maxDiffPixels: 500
    }
  }
});
