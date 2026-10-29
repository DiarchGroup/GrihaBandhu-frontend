import { expect, test, type BrowserContext } from "@playwright/test";
const project = "wf-project-a";
const base = `/api/v1/projects/${project}`;
const pdf = Buffer.from("%PDF-1.4\nSynthetic browser fixture document\n%%EOF");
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
  const response = await context.request.post("/api/v1/fixture/reset");
  expect(response.ok()).toBeTruthy();
});
test("document upload, review, version history, private inbox and account controls persist through reload", async ({
  page,
  context,
}, info) => {
  await page.goto(`/account-documents?project=${project}`);
  await expect(
    page.getByText("No documents have been uploaded."),
  ).toBeVisible();
  await context.request.post("/api/v1/fixture/options", {
    data: { failPut: true },
  });
  const upload = page.getByRole("form", {
    name: "Upload document",
    exact: true,
  });
  await upload.getByLabel("Document title").fill("Site agreement");
  await upload
    .getByLabel("Document file")
    .setInputFiles({
      name: "agreement.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
  await upload
    .getByRole("button", { name: "Upload document", exact: true })
    .click();
  await expect(upload.getByRole("alert")).toContainText(
    "File storage is unavailable",
  );
  await expect(upload.getByLabel("Document title")).toHaveValue(
    "Site agreement",
  );
  await upload
    .getByRole("button", { name: "Upload document", exact: true })
    .click();
  const first = page.getByRole("article", {
    name: "Site agreement version 1",
    exact: true,
  });
  await expect(first).toContainText("Pending");
  const download = await Promise.all([
    page.waitForEvent("download"),
    first.getByRole("link", { name: "Download agreement.pdf" }).click(),
  ]);
  expect(download[0].suggestedFilename()).toMatch(/\.pdf$/);
  await page.reload();
  await expect(first).toContainText("Pending");
  await identity(context, "owner");
  await page.goto(`/account-documents?project=${project}`);
  await expect(
    page.getByRole("form", { name: "Upload document", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Save document review" }),
  ).toHaveCount(0);
  await identity(context, "reviewer");
  await page.goto(`/account-documents?project=${project}`);
  await page
    .getByLabel("Review feedback")
    .fill("Reviewed and approved against the agreed scope.");
  await page
    .getByRole("button", { name: "Save document review", exact: true })
    .click();
  await expect(first).toContainText("Approved");
  await identity(context, "staff");
  await page.goto("/account-notifications");
  const notification = page.getByRole("article", {
    name: "Document approved",
    exact: true,
  });
  await expect(notification).toContainText("Unread");
  await notification
    .getByRole("button", { name: "Mark as read", exact: true })
    .click();
  await expect(notification).not.toContainText("Unread");
  await page.reload();
  await expect(notification).not.toContainText("Unread");
  await page
    .getByRole("link", { name: "Open related project", exact: true })
    .click();
  await expect(first).toContainText("Approved");
  await first
    .getByRole("button", { name: "Upload new version", exact: true })
    .click();
  await upload
    .getByLabel("Document file")
    .setInputFiles({
      name: "agreement-v2.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.concat([pdf, Buffer.from("\nVersion 2")]),
    });
  await upload
    .getByRole("button", { name: "Upload document", exact: true })
    .click();
  await expect(
    page.getByRole("article", {
      name: "Site agreement version 2",
      exact: true,
    }),
  ).toContainText("Pending");
  await expect(first).toContainText("Approved");
  await expect(first).toContainText("Previous version");
  await page.screenshot({
    path: `test-results/workflows-library-${info.project.name}.png`,
    fullPage: true,
  });
  await page.goto("/account-preferences");
  await page
    .getByLabel("Receive new in-app document and planner notifications")
    .uncheck();
  await page
    .getByLabel(
      "Allow optional account activity logging and configured account analytics",
    )
    .uncheck();
  await page
    .getByRole("button", { name: "Save account preferences", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Account preferences saved." }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByLabel("Receive new in-app document and planner notifications"),
  ).not.toBeChecked();
  await expect(
    page.getByLabel(
      "Allow optional account activity logging and configured account analytics",
    ),
  ).not.toBeChecked();
  const exported = await context.request.get("/api/v1/account/export");
  expect(exported.ok()).toBeTruthy();
  const raw = await exported.text();
  expect(raw).toContain("staff@workflow-fixture.example");
  expect(raw).not.toContain("owner@workflow-fixture.example");
  expect(raw).not.toContain("storage_key");
  await page
    .getByRole("button", { name: "Clear my activity history", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm clear activity", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Cleared" }),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/workflows-preferences-${info.project.name}.png`,
    fullPage: true,
  });
  await identity(context, "other");
  await page.goto(`/account-documents?project=${project}`);
  await expect(
    page.getByText("Document access is unavailable for this project."),
  ).toBeVisible();
});
test("durable planner survives stopped wait and reload with one worker execution", async ({
  page,
  context,
}, info) => {
  await identity(context, "owner");
  const seeded = await context.request.post(
    `${base}/ai-planner/jobs/generate`,
    {
      data: {
        requestKey: crypto.randomUUID(),
        bhk: "2",
        kitchen: "closed L-shape",
        specials: [],
        features: [],
        vastu: "flexible",
        floors: 1,
      },
    },
  );
  expect(seeded.status()).toBe(202);
  const initial = (await seeded.json()) as { id: string };
  await expect
    .poll(
      async () => {
        const response = await context.request.get(
          `${base}/ai-planner/jobs/${initial.id}`,
        );
        return ((await response.json()) as { status: string }).status;
      },
      { timeout: 30_000 },
    )
    .toBe("SUCCEEDED");
  await context.request.post("/api/v1/fixture/options", {
    data: { delayMs: 3000 },
  });
  await page.goto(`/account-planner?project=${project}`);
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Regenerate Plan", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Waiting for your home plan",
      exact: true,
    }),
  ).toBeVisible();
  await expect
    .poll(
      async () =>
        (
          (await (
            await context.request.get("/api/v1/fixture/stats")
          ).json()) as { planCalls: number }
        ).planCalls,
    )
    .toBe(2);
  await page.getByRole("button", { name: "Stop waiting", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Stopped waiting for generation",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible({ timeout: 30_000 });
  expect(
    (
      (await (await context.request.get("/api/v1/fixture/stats")).json()) as {
        planCalls: number;
      }
    ).planCalls,
  ).toBe(2);
  await page.getByText("Recent planner jobs", { exact: true }).click();
  await expect(page.getByText(/Home plan · succeeded/)).toHaveCount(2);
  await page.screenshot({
    path: `test-results/workflows-planner-${info.project.name}.png`,
    fullPage: true,
  });
});

test("uncertain planner work requires an explicit close and new attempt with saved preferences", async ({
  page,
  context,
}) => {
  await identity(context, "owner");
  await context.request.post("/api/v1/fixture/options", {
    data: { failProvider: true },
  });
  const submitted = await context.request.post(
    `${base}/ai-planner/jobs/generate`,
    {
      data: {
        requestKey: crypto.randomUUID(),
        bhk: "2",
        kitchen: "closed L-shape",
        specials: [],
        features: [],
        vastu: "flexible",
        floors: 1,
      },
    },
  );
  expect(submitted.status()).toBe(202);
  const job = (await submitted.json()) as { id: string };
  await expect
    .poll(
      async () =>
        (
          (await (
            await context.request.get(`${base}/ai-planner/jobs/${job.id}`)
          ).json()) as { status: string }
        ).status,
      { timeout: 30_000 },
    )
    .toBe("UNCERTAIN");
  await page.goto(`/account-planner?project=${project}`);
  await page.getByText("Recent planner jobs", { exact: true }).click();
  await expect(page.getByText(/Home plan · uncertain/)).toBeVisible();
  expect(
    (
      (await (await context.request.get("/api/v1/fixture/stats")).json()) as {
        planCalls: number;
      }
    ).planCalls,
  ).toBe(1);
  await page
    .getByRole("button", { name: "Close uncertain job", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Restore preferences", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Generate My Plan/ }),
  ).toBeVisible();
  expect(
    (
      (await (await context.request.get("/api/v1/fixture/stats")).json()) as {
        planCalls: number;
      }
    ).planCalls,
  ).toBe(1);
  await context.request.post("/api/v1/fixture/options", {
    data: { failProvider: false },
  });
  await page.getByRole("button", { name: /Generate My Plan/ }).click();
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible({ timeout: 30_000 });
  expect(
    (
      (await (await context.request.get("/api/v1/fixture/stats")).json()) as {
        planCalls: number;
      }
    ).planCalls,
  ).toBe(2);
});

test("staff construction milestones retain failed edits and persist create, edit and confirmed deletion", async ({
  page,
}) => {
  await page.goto(`/orgadmin-projects/${project}?tab=milestones`);
  await expect(
    page.getByText("No construction milestones have been recorded."),
  ).toBeVisible();
  const form = page.getByRole("form", {
    name: "Add construction milestone",
    exact: true,
  });
  await form.getByLabel("Milestone title", { exact: true }).fill("Roof slab");
  await form
    .getByLabel("Target date or period", { exact: true })
    .fill("12 Nov 2026");
  let interrupted = false;
  await page.route(
    `**/api/v1/projects/${project}/milestones`,
    async (route) => {
      if (route.request().method() === "POST" && !interrupted) {
        interrupted = true;
        return route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ message: "Fixture milestone unavailable" }),
        });
      }
      return route.continue();
    },
  );
  await form
    .getByRole("button", { name: "Add milestone", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "Your edits are retained",
  );
  await expect(form.getByLabel("Milestone title", { exact: true })).toHaveValue(
    "Roof slab",
  );
  await form
    .getByRole("button", { name: "Add milestone", exact: true })
    .click();
  const row = page.getByRole("article", { name: "Roof slab", exact: true });
  await expect(row).toContainText("Upcoming");
  await row
    .getByRole("button", { name: "Edit milestone", exact: true })
    .click();
  const edit = page.getByRole("form", {
    name: "Edit construction milestone",
    exact: true,
  });
  await edit
    .getByRole("combobox", { name: "Milestone status", exact: true })
    .selectOption("Active");
  await edit
    .getByRole("button", { name: "Save milestone", exact: true })
    .click();
  await expect(row).toContainText("Active");
  await page.reload();
  await expect(row).toContainText("Active");
  await row
    .getByRole("button", { name: "Delete milestone", exact: true })
    .click();
  await row
    .getByRole("button", { name: "Cancel deletion", exact: true })
    .click();
  await expect(row).toBeVisible();
  await row
    .getByRole("button", { name: "Delete milestone", exact: true })
    .click();
  await row
    .getByRole("button", { name: "Confirm delete milestone", exact: true })
    .click();
  await expect(
    page.getByText("No construction milestones have been recorded."),
  ).toBeVisible();
});
