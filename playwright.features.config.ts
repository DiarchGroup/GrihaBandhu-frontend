import { defineConfig, devices } from "@playwright/test";

// Separate deterministic suite. Every API request goes to the loopback fixture;
// Next uses real server auth parsing against that fixture, not a dev auth bypass.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "feature-completion.spec.ts",
  workers: 1,
  timeout: 90_000,
  use: {
    baseURL: "http://localhost:3002",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3002",
    reuseExistingServer: false,
    env: {
      PORT: "3002",
      NEXT_PUBLIC_GA_MEASUREMENT_ID: "",
      PLAYWRIGHT_TEST: "false",
      NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:4312",
      BACKEND_ORIGIN: "http://127.0.0.1:4312",
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
