import { defineConfig } from "@playwright/test";

const PORT = 3211;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  // Turbopack dev mode compiles each route on-demand on its first hit, which
  // can occasionally exceed Playwright's 5s default assertion timeout —
  // that's dev-server compile latency, not app latency, so give it more room.
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
