import { expect, test, type BrowserContext } from "@playwright/test";
const project = "wf-project-a";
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
  await identity(context, "staff");
  expect(
    (await context.request.post("/api/v1/fixture/reset")).ok(),
  ).toBeTruthy();
});
test("internal contractor roster, review and project plan persist without dispatch or private-contact disclosure", async ({
  page,
  context,
}, info) => {
  await page.goto("/account-contractors");
  await expect(
    page.getByText("No contractor records have been added."),
  ).toBeVisible();
  const form = page.getByRole("form", {
    name: "Add contractor record",
    exact: true,
  });
  await form
    .getByRole("textbox", { name: "Contractor name", exact: true })
    .fill("Fixture mason");
  await form
    .getByRole("textbox", { name: "Trade", exact: true })
    .fill("Masonry");
  await form
    .getByRole("textbox", { name: "City", exact: true })
    .fill("Fixture city");
  await form
    .getByRole("textbox", { name: "Private contact details", exact: true })
    .fill("private-contact@fixture.example");
  await form
    .getByRole("textbox", { name: "Private operator notes", exact: true })
    .fill("Private organization note");
  const keys: string[] = [];
  let failed = false;
  await page.route("**/api/v1/contractors", async (route) => {
    if (route.request().method() === "POST") {
      keys.push(
        (route.request().postDataJSON() as { requestKey: string }).requestKey,
      );
      if (!failed) {
        failed = true;
        return route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ message: "Fixture save unavailable" }),
        });
      }
    }
    return route.continue();
  });
  await form
    .getByRole("button", { name: "Add contractor record", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "Your edits are retained",
  );
  await expect(
    form.getByRole("textbox", { name: "Contractor name", exact: true }),
  ).toHaveValue("Fixture mason");
  await form
    .getByRole("button", { name: "Add contractor record", exact: true })
    .click();
  const row = page.getByRole("article", {
    name: "Fixture mason roster record",
    exact: true,
  });
  await expect(row).toContainText("Internal review not recorded");
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
  await page.goto(`/account-contractors?project=${project}`);
  await expect(
    page.getByText(
      /No active, internally reviewed roster entries are available/,
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save contractor plan", exact: true }),
  ).toBeDisabled();
  await page.goto("/account-contractors");
  await row
    .getByRole("button", { name: "Record internal review", exact: true })
    .click();
  const review = page.getByRole("form", {
    name: "Internal review for Fixture mason",
    exact: true,
  });
  await review
    .getByRole("textbox", { name: "Internal review note", exact: true })
    .fill(
      "Operator checked record only; professional credentials remain unverified",
    );
  await review
    .getByRole("button", { name: "Save internal review", exact: true })
    .click();
  await expect(row).toContainText("Internal record review completed");
  const roster = (await (
    await context.request.get("/api/v1/contractors")
  ).json()) as { items: { id: string; revision: number }[] };
  const contractor = roster.items[0];
  await row
    .getByRole("button", { name: "Edit roster record", exact: true })
    .click();
  const edit = page.getByRole("form", {
    name: "Edit contractor record",
    exact: true,
  });
  expect(
    (
      await context.request.patch(`/api/v1/contractors/${contractor.id}`, {
        data: {
          expectedRevision: contractor.revision,
          availability: "AVAILABLE",
        },
      })
    ).ok(),
  ).toBeTruthy();
  await edit
    .getByRole("textbox", { name: "Contractor name", exact: true })
    .fill("Unsaved conflicting name");
  await edit
    .getByRole("button", { name: "Save contractor record", exact: true })
    .click();
  await expect(edit.getByRole("alert")).toContainText("changed");
  await expect(
    edit.getByRole("textbox", { name: "Contractor name", exact: true }),
  ).toHaveValue("Unsaved conflicting name");
  await edit.getByRole("button", { name: "Cancel edit", exact: true }).click();
  await page.goto(`/account-contractors?project=${project}`);
  const planning = page.getByRole("form", {
    name: "Record contractor plan",
    exact: true,
  });
  await planning
    .getByRole("combobox", { name: "Contractor to plan", exact: true })
    .selectOption(contractor.id);
  await planning
    .getByRole("textbox", {
      name: "Private project-team planning notes",
      exact: true,
    })
    .fill("Private planning note");
  await planning
    .getByRole("button", { name: "Save contractor plan", exact: true })
    .click();
  const plan = page.getByRole("article", {
    name: "Fixture mason contractor plan",
    exact: true,
  });
  await expect(plan).toContainText("Planned only — contractor not confirmed");
  await page.reload();
  await expect(plan).toContainText("Private planning note");
  await identity(context, "owner");
  await page.goto(`/account-contractors?project=${project}`);
  await expect(plan).toContainText("Planned only — contractor not confirmed");
  await expect(
    page.getByRole("form", { name: "Record contractor plan", exact: true }),
  ).toHaveCount(0);
  await expect(
    plan.getByRole("button", { name: "Cancel planning record", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(
    "private-contact@fixture.example",
  );
  await expect(page.locator("body")).not.toContainText(
    "Private organization note",
  );
  await expect(page.locator("body")).not.toContainText("Private planning note");
  await page.screenshot({
    path: `test-results/contractor-plan-viewer-${info.project.name}.png`,
    fullPage: true,
  });
  await identity(context, "staff");
  await page.goto(`/account-contractors?project=${project}`);
  await plan
    .getByRole("button", { name: "Cancel planning record", exact: true })
    .click();
  const cancel = plan.getByRole("form", {
    name: "Cancel plan for Fixture mason",
    exact: true,
  });
  await cancel
    .getByRole("textbox", { name: "Cancellation reason", exact: true })
    .fill("Private cancellation note");
  await cancel
    .getByRole("button", {
      name: "Confirm cancel planning record",
      exact: true,
    })
    .click();
  await expect(plan).toContainText("Planning record cancelled");
  await page.reload();
  await expect(plan).toContainText("Planning record cancelled");
});
