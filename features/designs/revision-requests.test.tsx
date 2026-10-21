import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeAll, afterAll, expect, it, vi } from "vitest";
import { EMPTY_PROJECT_ACCESS, PERMISSIONS } from "@/lib/permissions";
import RevisionRequests from "./revision-requests";
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn(), permissions: [] as string[] }));
vi.mock("@/lib/client/project-access-context", () => ({ useProjectAccess: () => ({ access: { permissions: mocks.permissions } }) }));
vi.mock("@/lib/client/project-data", () => ({ fetchProjectResource: mocks.read, writeProjectResource: mocks.write, isForbidden: (v: unknown) => v === "forbidden" }));
const global = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
beforeAll(() => { global.IS_REACT_ACT_ENVIRONMENT = true; });
afterAll(() => { global.IS_REACT_ACT_ENVIRONMENT = false; });
let root: Root, container: HTMLDivElement, client: QueryClient;
const row = { id: "revision_1", drawing_type: "2D floor plan", details: "Move kitchen wall", status: "Submitted", created_at: "2026-10-21T10:00:00.000Z", review_note: null };
async function render() {
  container = document.createElement("div"); document.body.append(container);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); root = createRoot(container);
  await act(async () => { root.render(<QueryClientProvider client={client}><RevisionRequests projectId="project_1" /></QueryClientProvider>); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
}
afterEach(async () => { await act(async () => root?.unmount()); container?.remove(); client?.clear(); vi.resetAllMocks(); mocks.permissions = []; });
it("shows homeowner request history and feedback without review controls", async () => {
  mocks.permissions = [PERMISSIONS.drawingRequestRevision, PERMISSIONS.drawingUploadRevision];
  mocks.read.mockResolvedValue([{ ...row, status: "In review", review_note: "Checking your changes" }]);
  await render(); expect(mocks.read).toHaveBeenCalledWith("project_1", "designs/revisions");
  expect(container.textContent).toContain("Checking your changes"); expect(container.textContent).toContain("In review"); expect(container.querySelector("form")).toBeNull();
});
it("shows staff review controls only for open requests", async () => {
  mocks.permissions = [PERMISSIONS.drawingReviewRevision]; mocks.read.mockResolvedValue([row, { ...row, id: "closed", status: "Completed" }]);
  await render(); expect(container.querySelectorAll("form")).toHaveLength(1);
  expect(container.querySelector("textarea")).toHaveAttribute("required");
  expect(Array.from(container.querySelectorAll("button")).find(b => b.textContent === "Save review")).toBeDisabled();
});
it("does not invent an empty history on failure or malformed data", async () => {
  mocks.read.mockResolvedValue([{ status: 9 }]); await render();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent("Could not load"); expect(container.textContent).not.toContain("No revision requests yet");
});
it("hides forbidden history", async () => { mocks.read.mockResolvedValue("forbidden"); await render(); expect(container.textContent).toBe(""); });
