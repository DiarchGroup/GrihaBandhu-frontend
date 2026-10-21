import { expect, test } from "@playwright/test";

const reference = "contact_b1da333c-228a-4f09-b999-39ea6a23d773";
test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", route => route.abort());
  await page.route("**/api/v1/user-action/**", route => route.fulfill({ json: { ok: true } }));
  await page.route("**/api/session/sync", route => route.fulfill({ json: { ok: true } }));
});

test("consultation captures qualification and retries an unconfirmed request with one key", async ({ page }, info) => {
  const captures: Record<string, unknown>[] = [];
  await page.route("**/api/v1/contact", async route => {
    captures.push(route.request().postDataJSON());
    if (captures.length === 1) return route.abort("failed");
    return route.fulfill({ status: 201, json: { reference, status: "received" } });
  });
  await page.goto("/?from=logout");
  const consultation = page.getByRole("link", { name: "Request a consultation", exact: true });
  await expect(consultation).toHaveAttribute("href", "/contact?source=hero");
  await consultation.click();
  await page.getByPlaceholder("Your full name").fill("Test Person");
  await page.getByPlaceholder("+91 98765 43210").fill("9876543210");
  await page.getByPlaceholder("Where are you building?").fill("Pune");
  await page.getByPlaceholder(/30 × 40/).fill("30 x 40 ft");
  await page.getByRole("combobox", { name: "When are you planning to start?" }).selectOption("within-3-months");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByRole("status")).toContainText("couldn’t confirm");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByRole("status")).toContainText(reference);
  expect(captures).toHaveLength(2);
  expect(captures[0].idempotencyKey).toBe(captures[1].idempotencyKey);
  expect(captures[1]).toMatchObject({ source: "hero", intent: "construction", timeframe: "within-3-months", consentToContact: true, city: "Pune" });
  await expect.poll(async () => page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.some(node => node.textContent?.includes('"ContactPage"')))).toBe(true);
  await page.screenshot({ path: `test-results/audit-contact-${info.project.name}.png`, fullPage: true });
});

test("platform intake displays disabled, pending, uncertain and synced states honestly", async ({ page }, info) => {
  test.skip(process.env.PLAYWRIGHT_TEST_ADMIN !== "true", "Requires the existing development-only platform-admin test identity");
  let enabled = false;
  let state = "pending";
  let synced = false;
  await page.route("**/api/intake?*", route => route.fulfill({ json: [{ id: reference, name: "Test Person", phone: "+919876543210", email: null, city: "Pune", plot_size: "30 x 40 ft", help_type: "Build a home", message: "Test enquiry", source: "hero", intent: "construction", timeframe: "within-3-months", consent_to_contact: true, created_at: "2026-10-21T00:00:00.000Z", crm_delivery: { status: state, attempts: state === "pending" ? 0 : 1, crm_lead_id: synced ? "a".repeat(24) : null, last_error_code: null } }] }));
  await page.route("**/api/intake/crm-status", route => route.fulfill({ json: { enabled, systemOfRecord: "Diarch360", direction: "one-way", automaticDelivery: false } }));
  await page.route("**/api/intake/*/history", route => route.fulfill({ json: [{ id: "event", action: "captured", created_at: "2026-10-21T00:00:00.000Z", after_json: {} }] }));
  await page.route("**/api/intake/*/crm-sync", route => {
    if (!synced) { state = "uncertain"; return route.fulfill({ status: 503, json: { error: "CRM handoff is unconfirmed. The enquiry remains saved." } }); }
    state = "synced"; return route.fulfill({ status: 201, json: { status: "synced", leadId: "a".repeat(24) } });
  });
  await page.goto("/platformadmin-intake");
  await expect(page.getByRole("heading", { name: "Enquiry intake" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to Diarch360" })).toBeDisabled();
  await expect(page.getByText("CRM handoff is disabled.", { exact: false })).toBeVisible();
  enabled = true; await page.reload();
  await page.getByRole("button", { name: "Send to Diarch360" }).click();
  await expect(page.getByText("CRM: Acknowledgement unconfirmed", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "View intake history" }).click();
  await expect(page.getByText(/2026-10-21T00:00:00.000Z · captured/)).toBeVisible();
  synced = true; await page.getByRole("button", { name: "Send to Diarch360" }).click();
  await expect(page.getByText("Diarch360 lead ID:", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to Diarch360" })).toHaveCount(0);
  await page.screenshot({ path: `test-results/audit-intake-${info.project.name}.png`, fullPage: true });
});
