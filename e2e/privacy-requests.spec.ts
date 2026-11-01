import { expect, test, type BrowserContext } from "@playwright/test";
async function identity(context: BrowserContext, role: string) {
  await context.addCookies([
    { name: "workflow_actor", value: role, domain: "localhost", path: "/" },
    {
      name: "wos_session",
      value: "workflow-fixture-only",
      domain: "localhost",
      path: "/",
    },
  ]);
}
test.beforeEach(async ({ context }) => {
  await context.route(
    /https?:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//,
    (route) => route.abort(),
  );
  await identity(context, "owner");
  expect(
    (await context.request.post("/api/v1/fixture/reset")).ok(),
  ).toBeTruthy();
});
test("own erasure request survives failure/reload, platform triage is real and erasure is never claimed", async ({
  page,
  context,
}, info) => {
  await page.goto("/account-preferences");
  const section = page.getByRole("region", {
    name: "Account erasure requests",
    exact: true,
  });
  await expect(
    section.getByText("No erasure requests have been recorded."),
  ).toBeVisible();
  const form = section.getByRole("form", {
    name: "Request erasure review",
    exact: true,
  });
  await form
    .getByRole("textbox", { name: "Reason for review", exact: true })
    .fill("Please review account erasure and required retention.");
  let failed = false;
  await page.route("**/api/v1/account/erasure-requests", (route) => {
    if (route.request().method() === "POST" && !failed) {
      failed = true;
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Fixture privacy request unavailable",
        }),
      });
    }
    return route.continue();
  });
  await form
    .getByRole("button", { name: "Submit erasure review request", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "Your edits are retained",
  );
  await expect(
    form.getByRole("textbox", { name: "Reason for review", exact: true }),
  ).toHaveValue("Please review account erasure and required retention.");
  await form
    .getByRole("button", { name: "Submit erasure review request", exact: true })
    .click();
  await expect(
    section.getByRole("heading", { name: "Requested", exact: true }),
  ).toBeVisible();
  await expect(form).toHaveCount(0);
  await page.reload();
  await expect(
    section.getByRole("heading", { name: "Requested", exact: true }),
  ).toBeVisible();
  const list = await context.request.get("/api/v1/account/erasure-requests");
  expect(((await list.json()) as { items: unknown[] }).items).toHaveLength(1);
  await identity(context, "platform");
  await page.goto("/platformadmin-privacy");
  const review = page.getByRole("form", {
    name: "Review erasure request for owner@workflow-fixture.example",
    exact: true,
  });
  await review
    .getByRole("combobox", { name: "Review status", exact: true })
    .selectOption("AWAITING_POLICY");
  await review
    .getByRole("textbox", { name: "Review note", exact: true })
    .fill(
      "Retention policy needs a separate decision. No records have been erased.",
    );
  await review
    .getByRole("button", { name: "Save erasure review", exact: true })
    .click();
  await expect(
    page.getByRole("article", {
      name: "Erasure request for owner@workflow-fixture.example",
      exact: true,
    }),
  ).toContainText("Awaiting retention policy");
  await page.screenshot({
    path: `test-results/privacy-review-${info.project.name}.png`,
    fullPage: true,
  });
  await identity(context, "owner");
  await page.goto("/account-preferences");
  await expect(
    section.getByRole("heading", {
      name: "Awaiting retention policy",
      exact: true,
    }),
  ).toBeVisible();
  await expect(section).toContainText(
    "No account, project, financial or audit records are deleted",
  );
  await section
    .getByRole("button", { name: "Withdraw request", exact: true })
    .click();
  await section
    .getByRole("button", { name: "Keep request", exact: true })
    .click();
  await expect(
    section.getByRole("heading", {
      name: "Awaiting retention policy",
      exact: true,
    }),
  ).toBeVisible();
  await section
    .getByRole("button", { name: "Withdraw request", exact: true })
    .click();
  await section
    .getByRole("button", { name: "Confirm withdraw request", exact: true })
    .click();
  await expect(
    section.getByRole("heading", { name: "Withdrawn", exact: true }),
  ).toBeVisible();
  await expect(form).toBeVisible();
  await identity(context, "other");
  await page.goto("/account-preferences");
  await expect(
    section.getByText("No erasure requests have been recorded."),
  ).toBeVisible();
});
