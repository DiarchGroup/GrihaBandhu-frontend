import { expect, test } from "@playwright/test";
test("operational readiness reports real scoped state and keeps unavailable providers explicit", async ({
  page,
  context,
}) => {
  await context.route(
    /https?:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//,
    (route) => route.abort(),
  );
  const identity = async (role: string) =>
    context.addCookies([
      { name: "workflow_actor", value: role, domain: "localhost", path: "/" },
      {
        name: "wos_session",
        value: "workflow-fixture-only",
        domain: "localhost",
        path: "/",
      },
    ]);
  await identity("staff");
  await context.request.post("/api/v1/fixture/reset");
  await page.goto("/account-operations");
  await expect(
    page.getByRole("heading", { name: "Operational readiness", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Your organization queue snapshot", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("row").filter({
      has: page.getByRole("rowheader", {
        name: "Online checkout",
        exact: true,
      }),
    }),
  ).toContainText("Unconfigured");
  await expect(
    page.getByText("No queued jobs.", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Refresh readiness", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Planner queue", exact: true }),
  ).toBeVisible();
  await identity("owner");
  await page.goto("/account-operations");
  await expect(
    page.getByText(
      "Operational readiness is available to organization and platform administrators.",
      { exact: true },
    ),
  ).toBeVisible();
  await identity("platform");
  await page.goto("/account-operations");
  await expect(
    page.getByText("Platform queue snapshot", { exact: false }),
  ).toBeVisible();
  expect(
    (
      (await (await context.request.get("/api/v1/fixture/stats")).json()) as {
        planCalls: number;
      }
    ).planCalls,
  ).toBe(0);
});
