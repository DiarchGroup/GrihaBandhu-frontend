import { expect, test, type BrowserContext } from "@playwright/test";
const project = "wf-project-a";
async function identity(context: BrowserContext, actor = "staff") {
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
  await identity(context);
  expect(
    (await context.request.post("/api/v1/fixture/reset")).ok(),
  ).toBeTruthy();
});
test("org admin opens an empty floor-plan tab without a project-context crash", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.goto(`/orgadmin-projects/${project}?tab=floor-plans`);
  await expect(
    page.getByText("No floor plans have been generated for this project yet.", {
      exact: true,
    }),
  ).toBeVisible({ timeout: 8000 });
  expect(failures).toEqual([]);
});

test("floor-plan list errors remain errors until a successful retry confirms empty state", async ({
  page,
}) => {
  const endpoint = `**/api/projects/${project}/ai-planner/sessions*`;
  await page.route(endpoint, (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ message: "Synthetic list failure" }),
    }),
  );
  await page.goto(`/orgadmin-projects/${project}?tab=floor-plans`);
  await expect(
    page.getByText("Couldn't load floor plans.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("No floor plans have been generated for this project yet.", {
      exact: true,
    }),
  ).toHaveCount(0);
  await page.unroute(endpoint);
  await page
    .getByRole("button", { name: "Retry floor plans", exact: true })
    .click();
  await expect(
    page.getByText("No floor plans have been generated for this project yet.", {
      exact: true,
    }),
  ).toBeVisible();
});

test("saved floor-plan failures retry into real persisted drawings that open privately", async ({
  page,
  context,
}) => {
  await identity(context, "owner");
  const response = await context.request.post(
    `/api/v1/projects/${project}/ai-planner/jobs/generate`,
    {
      data: {
        requestKey: crypto.randomUUID(),
        bhk: "2",
        kitchen: "closed",
        specials: [],
        features: [],
        vastu: "flexible",
        floors: 1,
      },
    },
  );
  expect(response.status()).toBe(202);
  const job = (await response.json()) as { id: string };
  await expect
    .poll(
      async () =>
        (
          (await (
            await context.request.get(
              `/api/v1/projects/${project}/ai-planner/jobs/${job.id}`,
            )
          ).json()) as { status: string }
        ).status,
      { timeout: 30000 },
    )
    .toBe("SUCCEEDED");
  await identity(context);
  const endpoint = `**/api/projects/${project}/ai-planner/sessions/*`;
  await page.route(endpoint, (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ message: "Synthetic saved-plan failure" }),
    }),
  );
  await page.goto(`/orgadmin-projects/${project}?tab=floor-plans`);
  await expect(
    page.getByText("Couldn't load the saved plan.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("This plan has no rendered drawings.", { exact: true }),
  ).toHaveCount(0);
  await page.unroute(endpoint);
  await page
    .getByRole("button", { name: "Retry saved plan", exact: true })
    .click();
  const preview = page
    .getByRole("link", { name: "Preview", exact: true })
    .first();
  await expect(preview).toBeVisible();
  const imagePath = await preview.getAttribute("href");
  expect(imagePath).toContain(`/api/v1/projects/${project}/ai-planner/images/`);
  const image = await context.request.get(imagePath!);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/png");
  const popupPromise = page.waitForEvent("popup");
  await preview.click();
  const popup = await popupPromise;
  await popup.waitForLoadState("load");
  await expect(popup).toHaveURL(/\/ai-planner\/images\//);
  await popup.close();
  await page.reload();
  await expect(preview).toBeVisible();
  await page.screenshot({
    path: `test-results/admin-floor-plans-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("link", { name: "Studio", exact: true }).first().click();
  await expect(page).toHaveURL(
    new RegExp(`/account-planner[?]project=${project}$`),
  );
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible();
});

test("admin document overview opens the durable library and reflects uploaded private files", async ({
  page,
  context,
}) => {
  await page.goto("/orgadmin-documents");
  const library = page.locator(`a[href="/orgadmin-documents/${project}"]`);
  await expect(library).toBeVisible();
  await library.click();
  await expect(
    page.getByText("No documents have been uploaded.", { exact: true }),
  ).toBeVisible();
  const form = page.getByRole("form", { name: "Upload document", exact: true });
  await form
    .getByLabel("Document title", { exact: true })
    .fill("Admin site agreement");
  await form.getByLabel("Document file", { exact: true }).setInputFiles({
    name: "admin-agreement.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\nSynthetic admin document\n%%EOF"),
  });
  await form
    .getByRole("button", { name: "Upload document", exact: true })
    .click();
  const row = page.getByRole("article", {
    name: "Admin site agreement version 1",
    exact: true,
  });
  await expect(row).toContainText("Pending");
  const download = row.getByRole("link", {
    name: "Download admin-agreement.pdf",
    exact: true,
  });
  const filePath = await download.getAttribute("href");
  const file = await context.request.get(filePath!);
  expect(file.status()).toBe(200);
  expect((await file.body()).toString()).toContain("Synthetic admin document");
  await page.goBack();
  await expect(
    page.getByRole("article").filter({
      has: page.locator(`a[href="/orgadmin-documents/${project}"]`),
    }),
  ).toContainText("1 versions");
  await library.click();
  await expect(row).toBeVisible();
  await page.screenshot({
    path: `test-results/admin-documents-${test.info().project.name}.png`,
    fullPage: true,
  });
  await identity(context, "other");
  const foreignFile = await context.request.get(filePath!);
  expect([403, 404]).toContain(foreignFile.status());
  expect((await foreignFile.body()).toString()).not.toContain(
    "Synthetic admin document",
  );
  const foreignList = await context.request.get(
    `/api/v1/projects/${project}/documents?limit=20`,
  );
  expect([403, 404]).toContain(foreignList.status());
  await identity(context, "owner");
  const forbiddenUpload = await context.request.post(
    `/api/v1/projects/${project}/documents`,
    {
      multipart: {
        title: "Unauthorized file",
        requestKey: crypto.randomUUID(),
        file: {
          name: "denied.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.4\nDenied fixture\n%%EOF"),
        },
      },
    },
  );
  expect(forbiddenUpload.status()).toBe(403);
  await identity(context);
  const list = (await (
    await context.request.get(`/api/v1/projects/${project}/documents?limit=20`)
  ).json()) as { total: number };
  expect(list.total).toBe(1);
});
