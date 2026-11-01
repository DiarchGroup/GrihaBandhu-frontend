import { createServer, type Server } from "node:http";
import { expect, test } from "@playwright/test";

// Opt-in local API fixture: this test never sends requests to the deployed backend.
test.skip(
  process.env.REVISION_BROWSER_TEST !== "true",
  "Run with the local revision fixture backend on port 4311",
);
test.describe.configure({ mode: "serial" });
test.setTimeout(90_000);
test.use({ channel: "chrome" });
let server: Server;
let requests: Record<string, unknown>[] = [];
const project = {
  id: "revision-test",
  project_name: "Revision test villa",
  customer_name: "Test Homeowner",
  organization_id: "org-test",
  location: "Patna",
  progress_percent: 10,
  days_on_site: 1,
  days_remaining: 100,
  amount_paid_inr: 0,
  total_budget_inr: 0,
  last_updated_at: "2026-10-21T00:00:00.000Z",
  alert_text: "",
  status: "In progress",
  project_type: "REGULAR",
};
test.beforeEach(async ({ context }) => {
  await context.route(
    /https?:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//,
    (route) => route.abort(),
  );
});
test.beforeAll(async () => {
  server = createServer(async (req, res) => {
    const architect = req.headers.cookie?.includes("revision_role=architect");
    const url = new URL(req.url!, "http://localhost");
    const send = (data: unknown, status = 200) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    };
    if (url.pathname.endsWith("/projects/mine")) return send([project]);
    if (url.pathname.endsWith("/revision-test/me"))
      return send({
        identity: {
          platformAdmin: false,
          organizationId: "org-test",
          orgRoles: ["member"],
        },
        project: {
          roles: [
            {
              id: architect
                ? "role_architect_designer"
                : "role_client_homeowner",
              name: architect ? "Architect/Designer" : "Client/Homeowner",
            },
          ],
        },
        permissions: [
          "project:view",
          "dashboard:view",
          "drawing:view",
          ...(architect
            ? ["drawing:upload_revision", "drawing:review_revision"]
            : ["drawing:request_revision", "drawing:upload_revision"]),
        ],
      });
    if (url.pathname.endsWith("/projects/revision-test")) return send(project);
    if (url.pathname.endsWith("/auth/me"))
      return send({
        id: "test-user",
        name: "Test User",
        email: "test@example.com",
      });
    if (url.pathname.endsWith("/designs"))
      return send({
        documents: [
          {
            id: "actual-catalog-record",
            title: "2D floor plans",
            status: "Approved",
            description: "Recorded fixture drawing description",
            fileType: "pdf",
            fileUrl: "",
            source: "catalog",
            version: "Rev 7",
          },
        ],
        revisions: {
          freeLimit: 3,
          used: requests.length,
          remaining: Math.max(3 - requests.length, 0),
        },
      });
    if (url.pathname.includes("/designs/revisions")) {
      if (req.method === "GET") return send(requests);
      let raw = "";
      for await (const chunk of req) raw += chunk.toString();
      const body = JSON.parse(raw);
      if (req.method === "POST") {
        if (requests.length >= 3)
          return send(
            { message: "All 3 included requests have been used" },
            400,
          );
        const row = {
          id: `revision_${requests.length}`,
          drawing_type: body.drawingType,
          details: body.details,
          status: "Submitted",
          created_at: new Date().toISOString(),
          review_note: null,
        };
        requests.push(row);
        return send(row, 201);
      }
      if (!architect) return send({ message: "Forbidden" }, 403);
      requests[0] = {
        ...requests[0],
        status: body.status,
        review_note: body.note,
      };
      return send(requests[0]);
    }
    if (url.pathname.endsWith("/sessions")) return send([]);
    return send({});
  });
  await new Promise<void>((resolve) =>
    server.listen(4311, "127.0.0.1", resolve),
  );
});
test.afterAll(async () => {
  if (server)
    await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("homeowner submits, architect reviews, homeowner sees feedback and exhausted quota", async ({
  page,
  context,
}, info) => {
  requests = [];
  await context.addCookies([
    {
      name: "wos_session",
      value: "local-fixture-only",
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.goto("/designs?project=revision-test");
  await page
    .getByRole("navigation", { name: "Tabs", exact: true })
    .getByRole("button", { name: "Floor", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "View full details for 2D floor plans",
      exact: true,
    })
    .click();
  const details = page.getByRole("dialog", {
    name: "2D floor plans",
    exact: true,
  });
  await expect(details).toContainText("actual-catalog-record");
  await expect(details).toContainText("Rev 7");
  await expect(details).toContainText("Not recorded");
  await expect(details).not.toContainText("Studio Axis");
  await expect(details).not.toContainText("32 MB");
  await details.getByRole("button", { name: "Close", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Request a Revision" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Revision details" })
    .fill("Please extend the kitchen by two feet.");
  await page
    .getByRole("button", { name: "Submit request", exact: true })
    .click();
  const history = page.getByRole("region", {
    name: "Revision requests",
    exact: true,
  });
  await expect(history).toContainText("Please extend the kitchen by two feet.");
  await expect(history).toContainText("Submitted");
  await expect(page.getByRole("button", { name: "Save review" })).toHaveCount(
    0,
  );
  await page.reload();
  await expect(history).toContainText("Submitted");
  await context.addCookies([
    {
      name: "revision_role",
      value: "architect",
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.goto("/design-projects/revision-test?tab=floor-plans");
  await expect(
    page.getByRole("heading", { name: "Revision requests", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Review status", { exact: true })
    .selectOption("Completed");
  await page
    .getByLabel("Feedback for homeowner")
    .fill("Kitchen extended. Updated drawing is in Floor Plans.");
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByRole("status")).toContainText("Review saved.");
  await expect(
    page
      .getByRole("region", { name: "Revision requests" })
      .getByText("Completed", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/revision-architect-${info.project.name}.png`,
    fullPage: true,
  });
  await context.addCookies([
    {
      name: "revision_role",
      value: "homeowner",
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.goto("/designs?project=revision-test");
  await expect(history).toContainText(
    "Kitchen extended. Updated drawing is in Floor Plans.",
  );
  for (let n = 0; n < 2; n++) {
    await page
      .getByRole("textbox", { name: "Revision details" })
      .fill(`Please review electrical changes ${n}.`);
    await page
      .getByRole("button", { name: "Submit request", exact: true })
      .click();
    await expect(history.locator("article")).toHaveCount(n + 2);
  }
  await expect(
    page.getByRole("button", { name: "Submit request", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(
      "All 3 included requests have been used. Paid revisions are not available online.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(/₹5,000|3-5 working days|review it immediately/),
  ).toHaveCount(0);
  await page.screenshot({
    path: `test-results/revision-homeowner-${info.project.name}.png`,
    fullPage: true,
  });
});
