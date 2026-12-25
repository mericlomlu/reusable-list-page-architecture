import { defineConfig, devices } from "@playwright/test";
import { readVariable } from "./e2e/environment.ts";

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.spec.ts",
  outputDir: "test-results",
  // TEST-05: a flaky test is a failing test, and a focused one hides others.
  retries: 0,
  forbidOnly: true,
  // One worker: the failure journeys stop the backend that all tests share.
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: readVariable("E2E_BASE_URL"),
    colorScheme: "light",
    contextOptions: { reducedMotion: "reduce" },
    timezoneId: "UTC",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
