import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
const project = "wf-project-a";
const phase = process.env.VISUAL_PHASE ?? "after";
const directory = path.resolve(
  process.env.VISUAL_EVIDENCE_DIR ?? "test-results/visual-evidence",
  `ui-${phase}`,
);
const pages = [
  {
    name: "floor-plans",
    route: `/orgadmin-projects/${project}?tab=floor-plans`,
    region: 'section:has(> header h2:text-is("Floor Plans"))',
    ready: "text=No floor plans have been generated for this project yet.",
  },
  {
    name: "milestones",
    route: `/orgadmin-projects/${project}?tab=milestones`,
    region: 'section[aria-label="Construction milestones"]',
    ready: 'form[aria-label="Add construction milestone"]',
  },
  {
    name: "documents",
    route: `/orgadmin-projects/${project}?tab=documents`,
    region: 'section[aria-label="Project documents"]',
    ready: 'form[aria-label="Upload document"]',
  },
  {
    name: "preferences",
    route: "/account-preferences",
    region: "main",
    ready: 'section[aria-label="Account preferences"] input[type="checkbox"]',
  },
  {
    name: "workflows",
    route: `/account-workflows?project=${project}`,
    region: "main",
    ready: 'form[aria-label="Request consultation"]',
  },
  {
    name: "contractors",
    route: "/account-contractors",
    region: 'section[aria-label="Organization contractor roster"]',
    ready: 'form[aria-label="Add contractor record"]',
  },
  {
    name: "packages",
    route: "/platformadmin-packages",
    actor: "platform",
    region: 'section[aria-label="Service package management"]',
    ready: 'form[aria-label="Create package draft"]',
  },
  {
    name: "readiness",
    route: "/account-operations",
    region: 'section[aria-label="Operational readiness"]',
    ready: 'section[aria-label="Operational readiness"] h2',
  },
  {
    name: "inbox",
    route: "/account-notifications",
    region: 'section[aria-label="Notification inbox"]',
    ready: 'section[aria-label="Notification inbox"] h1',
  },
  {
    name: "catalog",
    route: "/packages",
    region: 'section[aria-label="Published service packages"]',
    ready: 'section[aria-label="Published service packages"] h1',
  },
];
test.beforeEach(async ({ context }) => {
  await context.route(
    /https?:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//,
    (route) => route.abort(),
  );
  await context.addCookies([
    { name: "workflow_actor", value: "staff", domain: "localhost", path: "/" },
    {
      name: "wos_session",
      value: "workflow-fixture-only",
      domain: "localhost",
      path: "/",
    },
  ]);
  expect(
    (await context.request.post("/api/v1/fixture/reset")).ok(),
  ).toBeTruthy();
  mkdirSync(directory, { recursive: true });
});
for (const item of pages)
  test(`visual ${item.name}`, async ({ page, context }, info) => {
    if (item.actor)
      await context.addCookies([
        {
          name: "workflow_actor",
          value: item.actor,
          domain: "localhost",
          path: "/",
        },
      ]);
    if (item.name === "milestones")
      expect(
        (
          await context.request.post(`/api/v1/projects/${project}/milestones`, {
            data: {
              title: "Foundation inspection",
              date_label: "November 2026",
              status: "Active",
              sort_order: 0,
              requestKey: crypto.randomUUID(),
            },
          })
        ).status(),
      ).toBe(201);
    if (item.name === "documents")
      expect(
        (
          await context.request.post(`/api/v1/projects/${project}/documents`, {
            multipart: {
              title: "Site instructions",
              requestKey: crypto.randomUUID(),
              file: {
                name: "site-notes.pdf",
                mimeType: "application/pdf",
                buffer: Buffer.from(
                  "%PDF-1.4\nSynthetic visual fixture\n%%EOF",
                ),
              },
            },
          })
        ).status(),
      ).toBe(201);
    const failures: string[] = [];
    page.on("pageerror", (error) => failures.push(error.message));
    await page.goto(item.route);
    await expect(page.locator(item.ready).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(
      page
        .getByText(
          /Loading (preferences|document|contractor|package|published|notification)/,
        )
        .first(),
    ).toHaveCount(0);
    const region =
      item.name === "floor-plans"
        ? page
            .locator("section")
            .filter({
              has: page.getByRole("heading", {
                name: "Floor Plans",
                exact: true,
              }),
            })
            .last()
        : page.locator(item.region).last();
    await region.screenshot({
      path: `${directory}/${item.name}-${info.project.name}.png`,
      animations: "disabled",
      style: "header.sticky { visibility: hidden !important; }",
    });
    const size = await page.evaluate(() => ({
      viewport: innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    writeFileSync(
      `${directory}/${item.name}-${info.project.name}.json`,
      JSON.stringify({ ...size, errors: failures }),
    );
    if (phase === "after") {
      expect(size.document).toBeLessThanOrEqual(size.viewport + 1);
      expect(failures).toEqual([]);
      const control = region
        .locator(
          "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]",
        )
        .first();
      if (await control.count()) {
        await control.focus();
        await expect(control).toBeFocused();
        await page.keyboard.press("Tab");
        expect(
          await page.evaluate(() => document.activeElement?.tagName),
        ).not.toBe("BODY");
      }
    }
  });
test("visual established reference", async ({ page }, info) => {
  await page.goto(`/orgadmin-projects/${project}?tab=overview`);
  const panel = page
    .locator("section")
    .filter({
      has: page.getByRole("heading", {
        name: "Project Information",
        exact: true,
      }),
    })
    .last();
  await expect(panel).toBeVisible({ timeout: 15000 });
  await panel.screenshot({
    path: `${directory}/reference-${info.project.name}.png`,
    animations: "disabled",
    style: "header.sticky { visibility: hidden !important; }",
  });
});
test("visual document loading and failure states", async ({ page }, info) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const endpoint = `**/api/v1/projects/${project}/documents?*`;
  await page.route(endpoint, async (route) => {
    await pending;
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Preview storage temporarily unavailable",
      }),
    });
  });
  await page.goto(`/orgadmin-projects/${project}?tab=documents`);
  await expect(
    page.getByText("Loading documents…", { exact: true }),
  ).toBeVisible({ timeout: 15000 });
  const panel = page.locator('section[aria-label="Project documents"]');
  await panel.screenshot({
    path: `${directory}/documents-loading-${info.project.name}.png`,
    animations: "disabled",
    style: "header.sticky { visibility: hidden !important; }",
  });
  release();
  await expect(panel.getByRole("alert").first()).toContainText(
    "Preview storage temporarily unavailable",
  );
  await panel.screenshot({
    path: `${directory}/documents-error-${info.project.name}.png`,
    animations: "disabled",
    style: "header.sticky { visibility: hidden !important; }",
  });
});

test("visual compact layout, dark scheme and keyboard fields", async ({
  page,
  context,
}, info) => {
  test.skip(
    phase === "before",
    "The baseline collection predates compact-layout acceptance.",
  );
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  for (const item of pages) {
    await context.addCookies([
      {
        name: "workflow_actor",
        value: item.actor ?? "staff",
        domain: "localhost",
        path: "/",
      },
    ]);
    await page.goto(item.route);
    await expect(page.locator(item.ready).first()).toBeVisible({
      timeout: 15000,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(321);
  }
  await context.addCookies([
    { name: "workflow_actor", value: "staff", domain: "localhost", path: "/" },
  ]);
  await page.goto("/packages");
  const menu = page.locator("#mobile-navigation");
  await expect(menu).toBeHidden();
  await page
    .getByRole("button", { name: "Open navigation", exact: true })
    .click();
  await expect(menu).toBeVisible();
  await page
    .getByRole("button", { name: "Close navigation", exact: true })
    .click();
  await expect(menu).toBeHidden();
  await page.goto(`/orgadmin-projects/${project}?tab=documents`);
  const field = page.getByLabel("Document title", { exact: true });
  await field.focus();
  await expect(field).toBeFocused();
  await page.keyboard.type("Keyboard draft");
  await expect(field).toHaveValue("Keyboard draft");
  expect(
    await field.evaluate((node) => getComputedStyle(node).outlineStyle),
  ).not.toBe("none");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Document file", { exact: true })).toBeFocused();
  await page.locator('section[aria-label="Project documents"]').screenshot({
    path: `${directory}/documents-compact-dark-${info.project.name}.png`,
    animations: "disabled",
    style: "header.sticky { visibility: hidden !important; }",
  });
});
