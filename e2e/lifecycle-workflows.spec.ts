import { expect, test, type BrowserContext } from "@playwright/test";

const project = "wf-project-a";
const workspace = `/account-workflows?project=${project}`;
async function identity(context: BrowserContext, actor: string) {
  await context.addCookies([
    { name: "workflow_actor", value: actor, domain: "localhost", path: "/" },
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
  expect(
    (await context.request.post("/api/v1/fixture/workflow-seed")).ok(),
  ).toBeTruthy();
});

test("consultation request failure, manual scheduling and site assessment persist with role-specific controls", async ({
  page,
  context,
}, info) => {
  await identity(context, "owner");
  await page.goto(workspace);
  await expect(
    page.getByText("No consultations have been recorded."),
  ).toBeVisible();
  const form = page.getByRole("form", {
    name: "Request consultation",
    exact: true,
  });
  await form
    .getByRole("textbox", { name: "Consultation request details", exact: true })
    .fill("Please review the synthetic fixture site.");
  let failed = false;
  await page.route(
    `**/api/v1/projects/${project}/workflows/consultations`,
    async (route) => {
      if (route.request().method() === "POST" && !failed) {
        failed = true;
        return route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ message: "Fixture consultation unavailable" }),
        });
      }
      return route.continue();
    },
  );
  await form
    .getByRole("button", { name: "Save consultation request", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "Your edits are retained",
  );
  await expect(
    form.getByRole("textbox", {
      name: "Consultation request details",
      exact: true,
    }),
  ).toHaveValue("Please review the synthetic fixture site.");
  await form
    .getByRole("button", { name: "Save consultation request", exact: true })
    .click();
  await expect(
    page.getByRole("article", {
      name: "Consultation PHONE REQUESTED",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("form", { name: "Manage consultation", exact: true }),
  ).toHaveCount(0);
  await identity(context, "staff");
  await page.goto(workspace);
  const requested = page.getByRole("article", {
    name: "Consultation PHONE REQUESTED",
    exact: true,
  });
  await requested
    .getByText("Record consultation arrangement or outcome", { exact: true })
    .click();
  const manage = requested.getByRole("form", {
    name: "Manage consultation",
    exact: true,
  });
  await manage
    .getByLabel("Scheduled start time (UTC)", { exact: true })
    .fill("2027-01-10T09:00");
  await manage
    .getByLabel("Display timezone (IANA)", { exact: true })
    .fill("Asia/Kolkata");
  await manage.getByLabel("Duration in minutes", { exact: true }).fill("60");
  await manage
    .getByRole("textbox", { name: "Arrangement or outcome note", exact: true })
    .fill("Manually recorded fixture arrangement, no invitation sent.");
  await manage
    .getByRole("button", { name: "Save consultation record", exact: true })
    .click();
  const scheduled = page.getByRole("article", {
    name: "Consultation PHONE SCHEDULED",
    exact: true,
  });
  await expect(scheduled).toBeVisible();
  await page.reload();
  await expect(scheduled).toBeVisible();
  await scheduled
    .getByText("Record consultation arrangement or outcome", { exact: true })
    .click();
  const completion = scheduled.getByRole("form", {
    name: "Manage consultation",
    exact: true,
  });
  await completion
    .getByRole("combobox", {
      name: "Recorded consultation status",
      exact: true,
    })
    .selectOption("COMPLETED");
  await completion
    .getByRole("combobox", { name: "Recorded attendance", exact: true })
    .selectOption("PRESENT");
  await completion
    .getByRole("textbox", { name: "Recorded measurements", exact: true })
    .fill("Reported fixture plot 30 by 40 feet.");
  await completion
    .getByRole("textbox", { name: "Site observations", exact: true })
    .fill("Synthetic assessment; no external verification.");
  await completion
    .getByRole("textbox", { name: "Arrangement or outcome note", exact: true })
    .fill("Staff recorded the synthetic visit outcome.");
  await completion
    .getByRole("button", { name: "Save consultation record", exact: true })
    .click();
  await identity(context, "owner");
  await page.goto(workspace);
  const completed = page.getByRole("article", {
    name: "Consultation PHONE COMPLETED",
    exact: true,
  });
  await expect(completed).toContainText("Reported fixture plot 30 by 40 feet.");
  await expect(completed).toContainText("PRESENT");
  await expect(
    page.getByRole("form", { name: "Manage consultation", exact: true }),
  ).toHaveCount(0);
  await page.screenshot({
    path: `test-results/lifecycle-consultations-${info.project.name}.png`,
    fullPage: true,
  });
});

test("staff draft, publication and homeowner scope decision persist without contract or payment claims", async ({
  page,
  context,
}, info) => {
  await page.goto(workspace);
  const create = page.getByRole("form", {
    name: "Create scope proposal",
    exact: true,
  });
  await create
    .getByRole("combobox", { name: "Verified BOQ snapshot", exact: true })
    .selectOption("wf-estimate-version-a");
  await create
    .getByLabel("Proposal title", { exact: true })
    .fill("Synthetic construction scope");
  await create
    .getByRole("textbox", { name: "Included scope", exact: true })
    .fill("Fixture scope tied to a recorded verified BOQ snapshot.");
  await create
    .getByRole("textbox", {
      name: "Exclusions and assumptions (optional)",
      exact: true,
    })
    .fill("No legal signature or online payment.");
  await create
    .getByRole("button", { name: "Save draft proposal", exact: true })
    .click();
  const cardName = "Synthetic construction scope proposal version 1";
  let card = page.getByRole("article", { name: cardName, exact: true });
  await expect(card).toContainText("DRAFT");
  await identity(context, "owner");
  await page.goto(workspace);
  await expect(
    page.getByRole("article", { name: cardName, exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("No scope proposals have been recorded."),
  ).toBeVisible();
  await identity(context, "staff");
  await page.goto(workspace);
  card = page.getByRole("article", { name: cardName, exact: true });
  await card
    .getByRole("button", { name: "Publish scope proposal", exact: true })
    .click();
  await expect(card).toContainText("PUBLISHED");
  await expect(
    card.getByRole("form", { name: "Record scope decision", exact: true }),
  ).toHaveCount(0);
  await identity(context, "owner");
  await page.goto(workspace);
  card = page.getByRole("article", { name: cardName, exact: true });
  const decision = card.getByRole("form", {
    name: "Record scope decision",
    exact: true,
  });
  await expect(decision).toContainText(
    "Acceptance here does not sign a legal contract or collect payment.",
  );
  await decision
    .getByRole("combobox", { name: "Scope decision", exact: true })
    .selectOption("CHANGES_REQUESTED");
  await decision
    .getByRole("textbox", { name: "Scope decision note", exact: true })
    .fill("Please revise the synthetic kitchen scope.");
  await decision
    .getByRole("button", { name: "Save scope decision", exact: true })
    .click();
  await expect(card).toContainText("CHANGES REQUESTED");
  await page.reload();
  await expect(card).toContainText(
    "Please revise the synthetic kitchen scope.",
  );
  await expect(
    page.getByText(
      /Acceptance here does not sign a legal contract or collect payment/,
    ),
  ).toHaveCount(0);
  const data = await context.request.get(
    `/api/v1/projects/${project}/workflows/proposals`,
  );
  expect(data.ok()).toBeTruthy();
  expect(
    ((await data.json()) as { items: { estimateVersionId: string }[] }).items[0]
      .estimateVersionId,
  ).toBe("wf-estimate-version-a");
  await page.screenshot({
    path: `test-results/lifecycle-proposals-${info.project.name}.png`,
    fullPage: true,
  });
});

test("public franchise capture retries safely and platform-only internal triage persists", async ({
  page,
  context,
}, info) => {
  await context.clearCookies();
  await page.goto("/franchise");
  const form = page.getByRole("form", {
    name: "Franchise application",
    exact: true,
  });
  await form
    .getByLabel("Your name", { exact: true })
    .fill("Synthetic browser applicant");
  await form.getByLabel("Contact phone", { exact: true }).fill("9999999998");
  await form
    .getByLabel("City (optional)", { exact: true })
    .fill("Fixture city");
  let failed = false;
  await page.route("**/api/v1/franchise/applications", async (route) => {
    if (route.request().method() === "POST" && !failed) {
      failed = true;
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ message: "Fixture intake unavailable" }),
      });
    }
    return route.continue();
  });
  await form
    .getByRole("button", { name: "Submit franchise application", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "Your details are retained",
  );
  await expect(form.getByLabel("Your name", { exact: true })).toHaveValue(
    "Synthetic browser applicant",
  );
  await form
    .getByRole("button", { name: "Submit franchise application", exact: true })
    .click();
  await expect(
    page.getByRole("region", {
      name: "Franchise application receipt",
      exact: true,
    }),
  ).toContainText("It does not approve a franchise");
  await identity(context, "staff");
  expect(
    (await context.request.get("/api/v1/franchise/reviews")).status(),
  ).toBe(403);
  await identity(context, "platform");
  await page.goto("/platformadmin-franchise");
  const review = page.getByRole("form", {
    name: "Review application Synthetic browser applicant",
    exact: true,
  });
  await review
    .getByRole("combobox", { name: "Internal review status", exact: true })
    .selectOption("INFORMATION_REQUIRED");
  await review
    .getByLabel("Reported budget range", { exact: true })
    .fill("Self-reported 20 lakh, unverified");
  await review
    .getByRole("textbox", { name: "Review note", exact: true })
    .fill("Internal fixture note. No message was sent.");
  await review
    .getByRole("button", { name: "Save franchise review", exact: true })
    .click();
  const card = page.getByRole("article", {
    name: "Franchise application Synthetic browser applicant",
    exact: true,
  });
  await expect(card.getByRole("heading")).toContainText("INFORMATION REQUIRED");
  await page.reload();
  await expect(card.getByRole("heading")).toContainText("INFORMATION REQUIRED");
  await expect(
    review.getByLabel("Reported budget range", { exact: true }),
  ).toHaveValue("Self-reported 20 lakh, unverified");
  await card.getByText("Private review history", { exact: true }).click();
  await expect(
    card.getByRole("region", {
      name: "Review history Synthetic browser applicant",
      exact: true,
    }),
  ).toContainText("Internal fixture note. No message was sent.");
  const funnel = await context.request.get("/api/v1/franchise/reviews/funnel");
  expect(await funnel.json()).toMatchObject({
    total: 1,
    statuses: { INFORMATION_REQUIRED: 1, NEW: 0 },
  });
  await page.screenshot({
    path: `test-results/lifecycle-franchise-${info.project.name}.png`,
    fullPage: true,
  });
});
