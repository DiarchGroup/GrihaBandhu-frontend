import { expect, test, type BrowserContext } from "@playwright/test";
const project = "wf-project-a";
const endpoint = `/api/v1/projects/${project}/documents`;
const pdf = Buffer.from("%PDF-1.4\nDocument history fixture\n%%EOF");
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
test("document history pagination, filtering and obsolete-review protection use saved records", async ({
  page,
  context,
}, info) => {
  let first = "";
  for (let index = 0; index < 22; index++) {
    const response = await context.request.post(endpoint, {
      multipart: {
        title: index === 0 ? "Agreement" : `Site record ${index}`,
        requestKey: crypto.randomUUID(),
        file: {
          name: `record-${index}.pdf`,
          mimeType: "application/pdf",
          buffer: pdf,
        },
      },
    });
    expect(response.status()).toBe(201);
    if (index === 0) first = ((await response.json()) as { id: string }).id;
  }
  const version = await context.request.post(endpoint, {
    multipart: {
      title: "Agreement",
      supersedesId: first,
      requestKey: crypto.randomUUID(),
      file: {
        name: "agreement-v2.pdf",
        mimeType: "application/pdf",
        buffer: pdf,
      },
    },
  });
  expect(version.status()).toBe(201);
  await page.goto(`/account-documents?project=${project}`);
  await expect(
    page.getByText("23 document versions match · 20 loaded"),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Load older document versions", exact: true })
    .click();
  await expect(
    page.getByText("23 document versions match · 23 loaded"),
  ).toBeVisible();
  const filter = page.getByRole("form", {
    name: "Filter document history",
    exact: true,
  });
  await filter
    .getByRole("textbox", { name: "Search title or filename", exact: true })
    .fill("Agreement");
  await filter
    .getByRole("button", { name: "Apply document filters", exact: true })
    .click();
  await expect(
    page.getByText("2 document versions match · 2 loaded"),
  ).toBeVisible();
  const older = page.getByRole("article", {
    name: "Agreement version 1",
    exact: true,
  });
  await expect(older).toContainText("Previous version");
  await expect(
    older.getByRole("button", { name: "Upload new version", exact: true }),
  ).toHaveCount(0);
  await identity(context, "reviewer");
  await page.reload();
  await expect(
    page.getByRole("article", { name: "Agreement version 2", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("article", { name: "Agreement version 1", exact: true })
      .getByRole("button", { name: "Save document review", exact: true }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("article", { name: "Agreement version 2", exact: true })
      .getByRole("button", { name: "Save document review", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("article", { name: "Agreement version 2", exact: true })
    .getByRole("button", { name: "View version history", exact: true })
    .click();
  await expect(
    page.getByText("Version history for Agreement", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("article", { name: "Agreement version 1", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("article", { name: "Agreement version 1", exact: true })
      .getByRole("button", { name: "Save document review", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("2 document versions match · 2 loaded"),
  ).toBeVisible();
  await filter
    .getByRole("textbox", { name: "Search title or filename", exact: true })
    .fill("not in saved history");
  await filter
    .getByRole("button", { name: "Apply document filters", exact: true })
    .click();
  await expect(
    page.getByText("No document versions match these filters."),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Show all documents", exact: true })
    .click();
  await expect(
    page.getByText("23 document versions match · 20 loaded"),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/documents-history-${info.project.name}.png`,
    fullPage: true,
  });
});
