import { expect, test } from "@playwright/test";

const SHOT = process.env.SHOT_DIR ?? "test-results";

test("materials page tabs switch between materials and suppliers", async ({ page }, info) => {
  test.setTimeout(90000);
  await page.goto("/orgadmin-materials");

  // The mock Playwright user is a portal member unless PLAYWRIGHT_TEST_ADMIN is
  // set (see lib/server/auth.ts), and /admin-* redirects anyone else away. Skip
  // rather than fail when the suite runs without that opt-in.
  if (!new URL(page.url()).pathname.startsWith("/orgadmin-materials")) {
    test.skip(true, "Set PLAYWRIGHT_TEST_ADMIN=true on the dev server to run the admin specs.");
  }

  // The page heading and both tabs are present regardless of backend state.
  await expect(page.getByRole("heading", { name: "Materials", level: 1 })).toBeVisible({ timeout: 30000 });
  const materialsTab = page.getByRole("button", { name: "Materials" });
  const suppliersTab = page.getByRole("button", { name: "Suppliers" });
  await expect(materialsTab).toBeVisible();
  await expect(suppliersTab).toBeVisible();

  await page.screenshot({ path: `${SHOT}/tab-materials-${info.project.name}.png`, fullPage: true });

  await suppliersTab.click();

  // Suppliers tab chrome: its own section heading, search box and add button.
  await expect(page.getByRole("heading", { name: "Suppliers", level: 2 })).toBeVisible({ timeout: 30000 });
  await expect(page.getByPlaceholder(/Search suppliers by name/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Add supplier" })).toBeVisible();
  // Stat cards render even with an empty/failed list.
  await expect(page.getByText("Total suppliers")).toBeVisible();

  // The table resolves to a real state rather than hanging on the spinner.
  await expect(page.getByText("Loading suppliers…")).toHaveCount(0, { timeout: 30000 });

  await page.screenshot({ path: `${SHOT}/tab-suppliers-${info.project.name}.png`, fullPage: true });

  // The add/edit modal opens and validates a missing name.
  await page.getByRole("button", { name: "Add supplier", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add supplier" });
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: `${SHOT}/supplier-form-${info.project.name}.png`, fullPage: true });
  // Scoped to the dialog: the toolbar's "Add supplier" also matches otherwise.
  await dialog.getByRole("button", { name: "Add Supplier", exact: true }).click();
  await expect(page.getByText("Give the supplier a name.")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Add supplier" })).toHaveCount(0);

  // Switching back to materials restores that tab's table.
  await materialsTab.click();
  await expect(page.getByRole("heading", { name: "Material catalogue", level: 2 })).toBeVisible();
});
