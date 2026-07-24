import { expect, test } from "@playwright/test";

test("portal layout renders the current project dashboard shell", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/dashboard");

  await expect(page.getByAltText("GrihaBandhu")).toBeVisible();

  // On mobile viewports, the sidebar drawer is hidden by default. Open it to check the links.
  const openMenuButton = page.getByLabel("Open menu");
  const isMobile = await openMenuButton.isVisible();
  if (isMobile) {
    await openMenuButton.click();
    await expect(page.getByRole("link", { name: "Live Monitor" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Material Hub" })).toBeVisible();
    await page.getByLabel("Close menu").click();
  } else {
    // On desktop, the username and sidebar links are visible directly
    await expect(page.getByText("Ranjan Ojha")).toBeVisible();
    await expect(page.getByRole("link", { name: "Live Monitor" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Material Hub" })).toBeVisible();
    // The project reference ID is only visible on desktop (hidden on mobile)
    await expect(page.getByText("GRB-2026-0412")).toBeVisible({ timeout: 15000 });
  }

  await expect(page.getByRole("heading", { name: "Construction Timeline" })).toBeVisible();
});

test("material hub syncs category into the URL", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/materials");

  // On mobile, the category selection is a dropdown, on desktop it uses button chips
  const selectDropdown = page.getByLabel("Category");
  if (await selectDropdown.isVisible()) {
    await selectDropdown.click();
    await page.getByRole("option", { name: "Steel" }).click();
  } else {
    await page.getByRole("button", { name: "Steel", exact: true }).click();
  }

  await expect(page).toHaveURL(/category=steel/);
  // Allow extra time for materials to compile and fetch from API
  await expect(page.getByText("Filtered Catalog")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("TMT Fe 550 Steel")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("OPC 53 Grade Cement")).not.toBeVisible();
});
