import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ access: vi.fn(), fetch: vi.fn() }));
vi.mock("@/lib/client/project-data", () => ({
  fetchProjectResource: mocks.access,
  isForbidden: (value: unknown) => value === "forbidden",
}));
vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: mocks.fetch }));
import ProjectWorkflows from "./project-workflows";
let root: Root;
let host: HTMLDivElement;
let client: QueryClient;
const timestamp = "2026-11-01T10:00:00.000Z";
const proposal = {
  id: "scope-1",
  projectId: "p",
  groupId: "g",
  version: 1,
  estimateVersionId: "snapshot",
  title: "Fixture scope",
  scopeText: "Recorded fixture scope",
  exclusionsText: "Recorded fixture exclusions",
  status: "PUBLISHED",
  decisionNote: null,
  decidedBy: null,
  decidedAt: null,
  revision: 1,
  createdBy: "staff",
  createdAt: timestamp,
  updatedAt: timestamp,
  estimate: {
    id: "snapshot",
    estimateId: "estimate",
    snapshotVersion: 1,
    grandTotalInr: 100000,
  },
};
async function mount(permissions: string[], roleId?: string) {
  mocks.access.mockResolvedValue({
    permissions,
    project: { roles: roleId ? [{ id: roleId, name: roleId }] : [] },
  });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <ProjectWorkflows projectId="p" />
      </QueryClientProvider>,
    );
  });
}
async function waitForView(assertion: () => void) {
  await vi.waitFor(
    async () => {
      await act(async () => {
        await Promise.resolve();
      });
      assertion();
    },
    { timeout: 2000, interval: 10 },
  );
}
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.fetch.mockImplementation((path: string) =>
    Promise.resolve(
      new Response(
        JSON.stringify({
          items: path.endsWith("/proposals") ? [proposal] : [],
          nextCursor: null,
        }),
      ),
    ),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  client.clear();
});
it("homeowner estimate grants permit scope decisions without exposing staff proposal publishing", async () => {
  await mount(
    ["project:view", "boq:view", "boq:create_estimate", "estimate:approve"],
    "role_client_homeowner",
  );
  await waitForView(() => {
    expect(
      host.querySelector('form[aria-label="Request consultation"]'),
    ).not.toBeNull();
    expect(
      host.querySelector('form[aria-label="Create scope proposal"]'),
    ).toBeNull();
    expect(
      host.querySelector('form[aria-label="Record scope decision"]'),
    ).not.toBeNull();
    expect(
      mocks.fetch.mock.calls.some(([path]) =>
        String(path).includes("proposal-sources"),
      ),
    ).toBe(false);
  });
});
it("staff can prepare proposals but cannot represent a homeowner scope decision", async () => {
  await mount(
    [
      "project:view",
      "project:edit",
      "boq:view",
      "boq:create_estimate",
      "estimate:approve",
    ],
    "role_project_manager",
  );
  await waitForView(() => {
    expect(
      host.querySelector(
        'article[aria-label="Fixture scope proposal version 1"]',
      ),
    ).not.toBeNull();
    expect(
      host.querySelector('form[aria-label="Create scope proposal"]'),
    ).not.toBeNull();
    expect(
      host.querySelector('form[aria-label="Record scope decision"]'),
    ).toBeNull();
    expect(host.textContent).toContain("does not send it externally");
  });
});
it("does not invent an empty consultation list on an API failure", async () => {
  mocks.fetch.mockResolvedValue(
    new Response(
      JSON.stringify({ message: "Fixture consultation storage unavailable" }),
      { status: 503 },
    ),
  );
  await mount(["project:view"]);
  await waitForView(() => {
    expect(host.querySelector('[role="alert"]')).toHaveTextContent(
      "storage unavailable",
    );
    expect(host.textContent).not.toContain(
      "No consultations have been recorded",
    );
  });
});
it("denied project access hides records before any workflow request", async () => {
  mocks.access.mockResolvedValue("forbidden");
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <ProjectWorkflows projectId="p" />
      </QueryClientProvider>,
    );
  });
  await waitForView(() => {
    expect(client.getQueryState(["project-workflow-access", "p"])?.status).toBe(
      "success",
    );
    expect(host.textContent).toBe("");
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
