import { defineConfig } from "@playwright/test";
import base from "./playwright.workflows.config";
export default defineConfig({
  ...base,
  testMatch: "visual-consistency.spec.ts",
  outputDir: "test-results/visual",
});
