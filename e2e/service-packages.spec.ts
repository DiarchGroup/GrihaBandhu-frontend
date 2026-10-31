import { expect, test, type BrowserContext } from "@playwright/test";
async function identity(context: BrowserContext) {
  await context.addCookies([
    {
      name: "workflow_actor",
      value: "platform",
      domain: "localhost",
      path: "/",
    },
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
test("operator drafts stay private until explicit publication; new versions replace atomically and archive honestly", async ({
  page,
  browser,
}, info) => {
  await page.goto("/platformadmin-packages");
  const form = page.getByRole("form", {
    name: "Create package draft",
    exact: true,
  });
  await form
    .getByRole("textbox", { name: "Package title", exact: true })
    .fill("Fixture consultation scope");
  await form
    .getByRole("textbox", { name: "Package description", exact: true })
    .fill("Synthetic package offer, never a production price");
  await form
    .getByRole("textbox", { name: "Included scope", exact: true })
    .fill("Recorded fixture consultation and planning scope");
  await form
    .getByRole("textbox", { name: "Exclusions", exact: true })
    .fill("No payment collection or automatic approval");
  await form
    .getByRole("textbox", { name: "Commercial terms", exact: true })
    .fill(
      "Synthetic operator-approved fixture terms. No legal contract or charge is created.",
    );
  let fail = true;
  await page.route("**/api/v1/service-packages/drafts", async (route) => {
    if (route.request().method() === "POST" && fail) {
      fail = false;
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ message: "Synthetic package save unavailable" }),
      });
    }
    return route.continue();
  });
  await form
    .getByRole("button", { name: "Save private draft", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "Your edits are retained",
  );
  await expect(
    form.getByRole("textbox", { name: "Package title", exact: true }),
  ).toHaveValue("Fixture consultation scope");
  await form
    .getByRole("button", { name: "Save private draft", exact: true })
    .click();
  const first = page.getByRole("article", {
    name: "Fixture consultation scope version 1",
    exact: true,
  });
  await expect(first).toContainText("DRAFT");
  const anonymous = await browser.newContext();
  await anonymous.route(
    /https?:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//,
    (route) => route.abort(),
  );
  const catalog = await anonymous.newPage();
  await catalog.goto("http://localhost:3004/packages");
  await expect(
    catalog.getByText("No service packages have been published.", {
      exact: false,
    }),
  ).toBeVisible();
  expect(
    (
      await anonymous.request.get(
        "http://localhost:3004/api/v1/service-packages/drafts",
      )
    ).status(),
  ).toBe(401);
  const publish = first.getByRole("form", {
    name: "Publish Fixture consultation scope version 1",
    exact: true,
  });
  await expect(
    publish.getByRole("button", {
      name: "Publish approved package",
      exact: true,
    }),
  ).toBeDisabled();
  await publish
    .getByRole("textbox", {
      name: "Approval reference or review evidence",
      exact: true,
    })
    .fill("Synthetic approved terms reference October31");
  await publish.getByRole("checkbox").check();
  await publish
    .getByRole("button", { name: "Publish approved package", exact: true })
    .click();
  await expect(first).toContainText("PUBLISHED");
  await catalog.reload();
  const offer = catalog.getByRole("article", {
    name: "Fixture consultation scope version 1",
    exact: true,
  });
  await expect(offer).toContainText("Quote required");
  await expect(offer).toContainText(
    "Synthetic operator-approved fixture terms",
  );
  await expect(
    offer.getByRole("link", { name: "Discuss this package", exact: true }),
  ).toHaveAttribute("href", /^\/contact\?/);
  await first
    .getByRole("button", { name: "Create new version", exact: true })
    .click();
  await form
    .getByRole("textbox", { name: "Package title", exact: true })
    .fill("Revised fixture scope");
  await form
    .getByRole("textbox", { name: "Included scope", exact: true })
    .fill("Updated recorded scope requiring a separate operator review");
  await form
    .getByRole("button", { name: "Save private draft", exact: true })
    .click();
  const second = page.getByRole("article", {
    name: "Revised fixture scope version 2",
    exact: true,
  });
  await expect(second).toContainText("DRAFT");
  await catalog.reload();
  await expect(offer).toBeVisible();
  await expect(
    catalog.getByRole("article", {
      name: "Revised fixture scope version 2",
      exact: true,
    }),
  ).toHaveCount(0);
  const nextPublish = second.getByRole("form", {
    name: "Publish Revised fixture scope version 2",
    exact: true,
  });
  await nextPublish
    .getByRole("textbox", {
      name: "Approval reference or review evidence",
      exact: true,
    })
    .fill("Synthetic revised terms approved for fixture");
  await nextPublish.getByRole("checkbox").check();
  await nextPublish
    .getByRole("button", { name: "Publish approved package", exact: true })
    .click();
  await expect(second).toContainText("PUBLISHED");
  await expect(first).toContainText("ARCHIVED");
  await catalog.reload();
  await expect(
    catalog.getByRole("article", {
      name: "Revised fixture scope version 2",
      exact: true,
    }),
  ).toBeVisible();
  await expect(offer).toHaveCount(0);
  await page.screenshot({
    path: `test-results/packages-operator-${info.project.name}.png`,
    fullPage: true,
  });
  await catalog.screenshot({
    path: `test-results/packages-public-${info.project.name}.png`,
    fullPage: true,
  });
  await second
    .getByRole("button", { name: "Archive version", exact: true })
    .click();
  const archive = second.getByRole("form", {
    name: "Archive Revised fixture scope version 2",
    exact: true,
  });
  await archive
    .getByRole("textbox", { name: "Archive reason", exact: true })
    .fill("Synthetic offer withdrawn from fixture catalog");
  await archive
    .getByRole("button", { name: "Confirm archive version", exact: true })
    .click();
  await expect(second).toContainText("ARCHIVED");
  await catalog.reload();
  await expect(
    catalog.getByText("No service packages have been published.", {
      exact: false,
    }),
  ).toBeVisible();
  await anonymous.close();
});
test("catalog errors remain errors and a retry shows the truthful empty state", async ({
  page,
}) => {
  let fail = true;
  await page.route("**/api/v1/service-packages", async (route) => {
    if (fail)
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ message: "Synthetic catalog unavailable" }),
      });
    return route.continue();
  });
  await page.goto("/packages");
  await expect(
    page.getByRole("link", { name: "Privacy enquiries", exact: true }),
  ).toHaveAttribute("href", "/contact");
  await expect(
    page.getByRole("link", { name: "Service terms enquiries", exact: true }),
  ).toHaveAttribute("href", "/contact");
  await expect(
    page
      .getByRole("region", { name: "Published service packages", exact: true })
      .getByRole("alert"),
  ).toContainText("Synthetic catalog unavailable");
  await expect(
    page.getByText("No service packages have been published.", {
      exact: false,
    }),
  ).toHaveCount(0);
  fail = false;
  await page
    .getByRole("button", { name: "Refresh catalog", exact: true })
    .click();
  await expect(
    page.getByText("No service packages have been published.", {
      exact: false,
    }),
  ).toBeVisible();
});
