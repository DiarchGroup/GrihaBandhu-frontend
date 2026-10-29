import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { expect, test, type BrowserContext } from "@playwright/test";

let server: Server;
let state: string | null;
let saveFails: boolean;
let gstFails: boolean;
let convertFails: boolean;
let boqFails: boolean;
let emptyBoq: boolean;
let plannerFails: boolean;
let paymentFails: boolean;
let projectType: string;
let saves = 0;
let rateWrites = 0;
let generations = 0;
let paymentReads = 0;
let hidePayment = false;
let gstRows: Record<string, unknown>[];
let savedPlan: boolean;
let jobs: Record<string, unknown>[] = [];
const projectId = "feature-fixture";
const project = () => ({
  id: projectId,
  organization_id: "org-fixture",
  project_name: "Feature fixture villa",
  customer_name: "Fixture Homeowner",
  location: "Patna",
  status: "In Progress",
  progress_percent: 20,
  days_on_site: 10,
  days_remaining: 100,
  total_budget_inr: 10000,
  amount_paid_inr: 2000,
  alert_text: "",
  last_updated_at: "2026-10-29T00:00:00Z",
  project_type: projectType,
});
const boqLine = {
  id: "line1",
  material_id: "m1",
  label: "Fixture concrete",
  category: "Structure",
  unit: "m³",
  quantity: 10,
  unit_rate_inr: 100,
  effective_quantity: 11,
  taxable_amount_inr: 1150,
  total_inr: 1150,
  wastage_percent: 10,
  margin_percent: 10,
  discount_percent: 5,
  hsn_sac_code: "2523",
  rate_snapshot_json: {
    effectiveQuantity: 11,
    baseAmount: 1100,
    marginAmount: 110,
    discountAmount: 60.5,
  },
};
const plan = {
  summary: "Saved fixture home plan restored from the backend.",
  floors: [],
  rooms: [],
  drawings: [],
};
const preferences = {
  bhk: "2",
  floors: 1,
  kitchen: "closed",
  specials: [],
  features: [],
  vastu: "flexible",
};
async function identity(context: BrowserContext, role: string) {
  await context.addCookies([
    {
      name: "wos_session",
      value: "local-fixture-only",
      domain: "localhost",
      path: "/",
    },
    { name: "fixture_role", value: role, domain: "localhost", path: "/" },
  ]);
}

test.beforeAll(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url!, "http://localhost");
    const path = url.pathname;
    const role =
      /fixture_role=(\w+)/.exec(req.headers.cookie ?? "")?.[1] ?? "owner";
    const send = (body: unknown, status = 200) => {
      if (!res.destroyed) {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(body));
      }
    };
    const json = async () => {
      let raw = "";
      for await (const chunk of req) raw += chunk.toString();
      return raw ? JSON.parse(raw) : {};
    };
    if (path.endsWith("/auth/me"))
      return send({
        id: "fixture-user",
        name: "Fixture User",
        email: "fixture@example.com",
        organizationId: "org-fixture",
        orgRoles: [role === "admin" ? "admin" : "member"],
        isPlatformAdmin: role === "platform",
      });
    if (path.endsWith("/organizations/me")) {
      if (req.method === "PATCH") {
        saves++;
        const body = await json();
        expect(Object.keys(body)).toEqual(["state"]);
        if (saveFails) {
          saveFails = false;
          return send({ message: "Fixture save unavailable" }, 503);
        }
        state = body.state;
      }
      return send({ id: "org-fixture", name: "Fixture organization", state });
    }
    if (path.endsWith("/gst-rates")) {
      if (req.method === "POST") {
        rateWrites++;
        if (role !== "platform")
          return send({ message: "Requires platform admin" }, 403);
        const body = await json();
        expect(Object.keys(body).sort()).toEqual(["hsnSacCode", "ratePercent"]);
        if (gstFails) {
          gstFails = false;
          return send({ message: "Fixture rate unavailable" }, 503);
        }
        const now = new Date().toISOString();
        gstRows.forEach((row) => {
          if (row.hsn_sac_code === body.hsnSacCode && !row.effective_to)
            row.effective_to = now;
        });
        const row = {
          id: `rate-${gstRows.length}`,
          hsn_sac_code: body.hsnSacCode,
          rate_percent: body.ratePercent,
          effective_from: now,
          effective_to: null,
        };
        gstRows.push(row);
        return send(row, 201);
      }
      return send(gstRows);
    }
    if (path.endsWith("/convert-to-regular")) {
      if (convertFails) {
        convertFails = false;
        return send({ message: "Fixture conversion denied" }, 403);
      }
      projectType = "REGULAR";
      return send(project(), 201);
    }
    if (path.endsWith("/projects/mine") || path.endsWith("/projects"))
      return send([project()]);
    if (path.endsWith(`/${projectId}/me`))
      return send({
        identity: {
          platformAdmin: role === "platform",
          organizationId: "org-fixture",
          orgRoles: [role],
        },
        project: { roles: [] },
        permissions: [
          "project:view",
          "project:edit",
          "drawing:view",
          "dashboard:view",
          "boq:view",
          "boq:create_estimate",
          ...(!hidePayment ? ["payment:view"] : []),
        ],
      });
    if (path.endsWith(`/${projectId}`)) return send(project());
    if (path.endsWith("/boq")) {
      if (boqFails) {
        return send({ message: "Fixture BOQ unavailable" }, 503);
      }
      return send({
        lines: emptyBoq ? [] : [boqLine],
        subtotal: emptyBoq ? 0 : 1150,
        cgst: emptyBoq ? 0 : 103,
        sgst: emptyBoq ? 0 : 104,
        igst: 0,
        gst: emptyBoq ? 0 : 207,
        grandTotal: emptyBoq ? 0 : 1357,
      });
    }
    if (path.endsWith("/payments")) {
      paymentReads++;
      if (paymentFails) {
        paymentFails = false;
        return send({ message: "Fixture payment unavailable" }, 503);
      }
      return send({
        scheduleTotal: 10000,
        paidTotal: 2000,
        milestones: [
          { id: "paid", label: "Foundation", status: "Paid", amount_inr: 2000 },
          { id: "due", label: "Slab", status: "Due", amount_inr: 8000 },
        ],
      });
    }
    if (path.endsWith("/dashboard"))
      return send({
        project: { progressPercent: 20, daysOnSite: 10, daysRemaining: 100 },
        milestones: [{ id: "ms1", title: "Foundation", status: "Done" }],
      });
    if (path.endsWith("/account/preferences"))
      return send({ inAppNotifications: true, analyticsEnabled: false });
    if (path.endsWith("/notifications"))
      return send({ items: [], unreadCount: 0, nextBefore: null });
    if (path.includes("/ai-planner/jobs")) {
      if (path.endsWith("/jobs")) return send(jobs);
      if (req.method === "POST" && path.endsWith("/generate")) {
        const body = await json();
        const existing = jobs.find((job) => job.requestKey === body.requestKey);
        if (existing) return send(existing, 202);
        generations++;
        const job = {
          id: randomUUID(),
          projectId,
          finishedAt: null,
          preferences,
          requestKey: body.requestKey,
          sessionId: "session1",
          kind: "GENERATE",
          status: "RUNNING",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          result: null,
          errorCode: null,
        };
        jobs.unshift(job);
        setTimeout(() => {
          savedPlan = true;
          Object.assign(job, {
            status: "SUCCEEDED",
            result: { sessionId: "session1", result: plan },
          });
        }, 3000);
        return send(job, 202);
      }
      const id = path.split("/").at(-1);
      return send(
        jobs.find((job) => job.id === id) ?? {},
        jobs.some((job) => job.id === id) ? 200 : 404,
      );
    }
    if (path.includes("/ai-planner/sessions")) {
      if (plannerFails) {
        plannerFails = false;
        return send({ message: "Fixture planner unavailable" }, 503);
      }
      if (path.endsWith("/sessions"))
        return send({
          sessions: savedPlan
            ? [
                {
                  id: "session1",
                  hasPlan: true,
                  createdAt: "2026-10-29T00:00:00Z",
                },
              ]
            : [],
        });
      return send({
        id: "session1",
        plan: savedPlan ? plan : null,
        messages: [],
        preferences,
      });
    }
    if (path.endsWith("/ai-planner/generate")) {
      generations++;
      savedPlan = true;
      await new Promise((resolve) => setTimeout(resolve, 3000));
      return send({ sessionId: "session1", plan }, 201);
    }
    if (
      path.endsWith("/members") ||
      path.endsWith("/users") ||
      path.endsWith("/materials") ||
      path.endsWith("/estimates") ||
      path.endsWith("/site-logs")
    )
      return send([]);
    if (path.endsWith("/user-action/session/start"))
      return send({ sessionId: "fixture-telemetry" }, 201);
    return send({});
  });
  await new Promise<void>((resolve) =>
    server.listen(4312, "127.0.0.1", resolve),
  );
});
test.beforeEach(async ({ context }) => {
  await context.route(
    /https?:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//,
    (route) => route.abort(),
  );
  jobs = [];
  state = null;
  saveFails = true;
  gstFails = true;
  convertFails = true;
  boqFails = false;
  emptyBoq = false;
  plannerFails = false;
  paymentFails = false;
  projectType = "REGULAR";
  gstRows = [];
  saves = 0;
  rateWrites = 0;
  generations = 0;
  paymentReads = 0;
  hidePayment = false;
  savedPlan = false;
});
test.afterAll(async () => {
  if (server)
    await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("organization state handles errors, persists and reloads", async ({
  page,
  context,
}, info) => {
  await identity(context, "admin");
  await page.goto("/orgadmin-settings");
  await expect(
    page.getByText("No registered state has been saved."),
  ).toBeVisible();
  await page.getByLabel("Registered state").fill(" Maharashtra ");
  await page.getByRole("button", { name: "Save state", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Fixture save unavailable" }),
  ).toContainText("Fixture save unavailable");
  await expect(page.getByLabel("Registered state")).toHaveValue(
    " Maharashtra ",
  );
  await page.getByRole("button", { name: "Save state", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Organization state saved." }),
  ).toContainText("Organization state saved.");
  expect(saves).toBe(2);
  await page.reload();
  await expect(page.getByLabel("Registered state")).toHaveValue("Maharashtra");
  await page.screenshot({
    path: `test-results/features-settings-${info.project.name}.png`,
    fullPage: true,
  });
});

test("GST platform controls save immediate rates and preserve history; org admin reads only", async ({
  page,
  context,
}, info) => {
  await identity(context, "platform");
  await page.goto("/platformadmin-materials");
  await page.getByRole("button", { name: "GST", exact: true }).click();
  await expect(page.getByText("No GST rates recorded yet.")).toBeVisible();
  await page.getByRole("button", { name: "Add GST rate", exact: true }).click();
  const modal = page.getByRole("dialog", { name: "Record GST rate" });
  await modal.getByLabel("HSN / SAC code", { exact: true }).fill("2523");
  await modal.getByLabel("Rate (%)", { exact: true }).fill("18.5");
  await modal.getByRole("button", { name: "Record Rate" }).click();
  await expect(modal.getByRole("alert")).toContainText("whole number");
  expect(rateWrites).toBe(0);
  await modal.getByLabel("Rate (%)", { exact: true }).fill("18");
  await modal.getByRole("button", { name: "Record Rate" }).click();
  await expect(modal.getByRole("alert")).toContainText(
    "Fixture rate unavailable",
  );
  await modal.getByRole("button", { name: "Record Rate" }).click();
  await expect(modal).toHaveCount(0);
  await expect(
    page.getByRole("cell", { name: "18%", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add GST rate", exact: true }).click();
  await modal.getByLabel("HSN / SAC code", { exact: true }).fill("2523");
  await modal.getByLabel("Rate (%)", { exact: true }).fill("12");
  await modal.getByRole("button", { name: "Record Rate" }).click();
  await expect(modal).toHaveCount(0);
  expect(gstRows).toHaveLength(2);
  expect(gstRows.filter((row) => !row.effective_to)).toHaveLength(1);
  await page.reload();
  await page.getByRole("button", { name: "GST", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "12%", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/features-gst-${info.project.name}.png`,
    fullPage: true,
  });
  await identity(context, "admin");
  await page.goto("/orgadmin-materials");
  await page.getByRole("button", { name: "GST", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "GST rates", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Add GST rate", exact: true }),
  ).toHaveCount(0);
});

test("BOQ analysis retries failures, handles empty state and shows recorded calculations", async ({
  page,
  context,
}, info) => {
  await identity(context, "admin");
  boqFails = true;
  await page.goto(`/orgadmin-projects/${projectId}?tab=boq`);
  await expect(
    page.getByRole("alert").filter({ hasText: "Fixture BOQ unavailable" }),
  ).toContainText("Fixture BOQ unavailable");
  boqFails = false;
  await page.getByRole("button", { name: "Retry BOQ" }).click();
  await page
    .getByRole("button", { name: "Material summary", exact: true })
    .click();
  await expect(
    page.getByRole("table", { name: "Material summary", exact: true }),
  ).toContainText("Fixture concrete");
  await page
    .getByRole("button", { name: "Rate analysis", exact: true })
    .click();
  await expect(
    page.getByRole("table", { name: "Rate analysis", exact: true }),
  ).toContainText("1,100");
  await page
    .getByRole("button", { name: "Wastage & margin", exact: true })
    .click();
  await expect(
    page.getByRole("table", { name: "Wastage and margin", exact: true }),
  ).toContainText("10%");
  await page.getByRole("button", { name: "Tax details", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Tax details", exact: true }),
  ).toContainText("1,357");
  await page.screenshot({
    path: `test-results/features-boq-${info.project.name}.png`,
    fullPage: true,
  });
  emptyBoq = true;
  await page.reload();
  await expect(
    page.getByText("No BOQ items have been added to this project yet."),
  ).toBeVisible();
});

test("failed demo conversion never unlocks local state; confirmed conversion survives reload", async ({
  page,
  context,
}) => {
  await identity(context, "admin");
  projectType = "DEMO";
  await page.goto(`/orgadmin-projects/${projectId}`);
  await page
    .getByRole("button", { name: "UNLOCK PROJECT", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Fixture conversion denied" }),
  ).toContainText("Fixture conversion denied");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("grb_details_filled_feature-fixture"),
    ),
  ).toBeNull();
  await expect(
    page.getByRole("button", { name: "UNLOCK PROJECT", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "UNLOCK PROJECT", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "UNLOCK PROJECT", exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "UNLOCK PROJECT", exact: true }),
  ).toHaveCount(0);
});

test("staff planner exposes restore errors, recovers a persisted plan and reloads", async ({
  page,
  context,
}, info) => {
  await identity(context, "admin");
  plannerFails = true;
  savedPlan = true;
  await page.goto(`/orgadmin-projects/${projectId}?tab=ai-planner`);
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Couldn't restore a saved plan" }),
  ).toContainText("Couldn't restore a saved plan");
  await page
    .getByRole("button", { name: "Check for saved plan", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible();
  expect(generations).toBe(0);
  await page.screenshot({
    path: `test-results/features-planner-${info.project.name}.png`,
    fullPage: true,
  });
});

test("analytics uses recorded data, retries failures and respects payment permission", async ({
  page,
  context,
}, info) => {
  await identity(context, "owner");
  paymentFails = true;
  await page.goto(`/analytics?project=${projectId}`);
  const tour = page.getByRole("button", { name: "Dismiss tour", exact: true });
  if (await tour.isVisible()) await tour.click();
  const payments = page.getByRole("region", {
    name: "Recorded payments",
    exact: true,
  });
  await expect(payments.getByRole("alert")).toContainText(
    "Fixture payment unavailable",
  );
  await payments
    .getByRole("button", { name: "Refresh recorded payments" })
    .click();
  await expect(payments).toContainText("8,000");
  await expect(
    page.getByRole("region", { name: "BOQ estimate totals" }),
  ).toContainText("1,357");
  await page.screenshot({
    path: `test-results/features-analytics-${info.project.name}.png`,
    fullPage: true,
  });
  hidePayment = true;
  paymentReads = 0;
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Project analytics", exact: true }),
  ).toBeVisible();
  await expect(payments).toHaveCount(0);
  expect(paymentReads).toBe(0);
});

test("interrupted generation checks persisted work without starting another generation", async ({
  page,
  context,
}) => {
  await identity(context, "admin");
  savedPlan = true;
  await page.goto(`/orgadmin-projects/${projectId}?tab=ai-planner`);
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Regenerate Plan", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Waiting for your home plan" }),
  ).toBeVisible();
  await expect.poll(() => generations).toBe(1);
  await page.getByRole("button", { name: "Stop waiting", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Stopped waiting for generation" }),
  ).toBeVisible();
  await expect.poll(() => jobs[0]?.status).toBe("SUCCEEDED");
  await page
    .getByRole("button", { name: "Check for saved plan", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Home Plan", exact: true }),
  ).toBeVisible();
  expect(generations).toBe(1);
});
