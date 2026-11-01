import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
export default defineConfig({
  testDir: "./e2e",
  testMatch: [
    "persisted-workflows.spec.ts",
    "admin-project-workflows.spec.ts",
    "documents-history.spec.ts",
    "lifecycle-workflows.spec.ts",
    "privacy-requests.spec.ts",
    "operations-readiness.spec.ts",
    "contractor-planning.spec.ts",
    "service-packages.spec.ts",
  ],
  workers: 1,
  timeout: 90_000,
  outputDir: "test-results/workflows",
  use: {
    baseURL: "http://localhost:3004",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command:
        "pnpm --config.manage-package-manager-versions=false --config.verify-deps-before-run=false test:fixture:build && pnpm --config.manage-package-manager-versions=false --config.verify-deps-before-run=false test:fixture:start",
      cwd: path.resolve(process.cwd(), "../GrihaBandhu-backend"),
      url: "http://127.0.0.1:4314/api/v1/health",
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        WORKFLOW_FIXTURE_DATABASE_URL:
          "postgresql://fixture:fixture@127.0.0.1:5439/grihabandhu_fixture",
        XDG_DATA_HOME: "/tmp/grihabandhu-pnpm",
      },
    },
    {
      command: "npm run dev",
      url: "http://localhost:3004",
      reuseExistingServer: false,
      env: {
        PORT: "3004",
        NEXT_PUBLIC_GA_MEASUREMENT_ID: "",
        PLAYWRIGHT_TEST: "false",
        NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:4314",
        BACKEND_ORIGIN: "http://127.0.0.1:4314",
      },
    },
  ],
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
