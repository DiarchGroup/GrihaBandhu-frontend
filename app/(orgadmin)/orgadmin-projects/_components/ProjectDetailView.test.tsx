import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { toProjectAccess } from "@/lib/permissions";
import { type Project } from "@/lib/projects";
import ProjectDetailView from "./ProjectDetailView";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/projects", async (load) => ({
  ...(await load<typeof import("@/lib/projects")>()),
  fetchProjectContacts: vi.fn(async () => ({})),
  fetchWithSessionRetry: vi.fn(async () =>
    Response.json([
      {
        id: "stage",
        title: "Recorded roof slab",
        date_label: "November",
        status: "Active",
        sort_order: 0,
      },
    ]),
  ),
}));
vi.mock("@/lib/client/project-data", async (load) => ({
  ...(await load<typeof import("@/lib/client/project-data")>()),
  fetchProjectResource: vi.fn(async () => ({ permissions: ["project:view"] })),
}));
it("shows recorded construction stages to a project viewer while keeping editing unavailable", async () => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  try {
    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <ProjectAccessProvider
            projectId="p"
            access={toProjectAccess({ permissions: ["project:view"] })}
          >
            <ProjectDetailView
              project={
                {
                  id: "p",
                  name: "Synthetic villa",
                  projectType: "REGULAR",
                } as Project
              }
              initialTab="milestones"
            />
          </ProjectAccessProvider>
        </QueryClientProvider>,
      ),
    );
    await vi.waitFor(async () => {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(host.textContent).toContain("Recorded roof slab");
    });
    expect(
      [...host.querySelectorAll("button")].some(
        (row) => row.textContent === "Milestones",
      ),
    ).toBe(true);
    expect(
      host.querySelector('form[aria-label="Add construction milestone"]'),
    ).toBeNull();
    expect(host.textContent).not.toContain("Edit milestone");
    expect(host.textContent).not.toContain("Coming soon");
  } finally {
    await act(async () => root.unmount());
    client.clear();
    host.remove();
  }
});
