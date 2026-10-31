import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { toProjectAccess } from "@/lib/permissions";
import { fetchProjectResource } from "@/lib/client/project-data";
import { documentRequest } from "./api";
import ProjectDocuments from "./project-documents";
vi.mock("@/lib/client/project-data", () => ({
  fetchProjectResource: vi.fn(),
  isForbidden: () => false,
}));
vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api")>()),
  documentRequest: vi.fn(),
}));
let root: Root;
let host: HTMLDivElement;
let client: QueryClient;
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  vi.mocked(documentRequest).mockResolvedValue({
    items: [],
    total: 0,
    nextBefore: null,
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  host.remove();
});
async function render(
  contextProject: string,
  targetProject: string,
  permissions = ["project:view", "project:edit"],
) {
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <ProjectAccessProvider
          projectId={contextProject}
          access={toProjectAccess({ permissions })}
        >
          <ProjectDocuments projectId={targetProject} />
        </ProjectAccessProvider>
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
it("rechecks the target project instead of borrowing an enclosing project's grants", async () => {
  vi.mocked(fetchProjectResource).mockResolvedValue({ permissions: [] });
  await render("project-a", "project-b");
  expect(fetchProjectResource).toHaveBeenCalledWith("project-b", "me");
  expect(documentRequest).not.toHaveBeenCalled();
  expect(host.textContent).toContain("Document access is unavailable");
});
it("trusts a matching scoped context and reads the bounded history endpoint", async () => {
  await render("project-a", "project-a");
  expect(fetchProjectResource).not.toHaveBeenCalled();
  expect(documentRequest).toHaveBeenCalledWith(
    "project-a",
    "?limit=20",
    expect.anything(),
  );
  expect(host.textContent).toContain("No documents have been uploaded");
});
it("does not expose new review or replacement actions for an obsolete pending version", async () => {
  vi.mocked(documentRequest).mockResolvedValue({
    items: [
      {
        id: "old",
        projectId: "p",
        groupId: "g",
        version: 1,
        supersedesId: null,
        title: "Agreement",
        filename: "agreement.pdf",
        contentType: "application/pdf",
        bytes: 100,
        status: "Pending",
        createdBy: "author",
        createdAt: "2026-10-31",
        reviewNote: null,
        reviewedAt: null,
        downloadPath: "/api/v1/projects/p/documents/old/file",
        isLatest: false,
      },
    ],
    total: 1,
    nextBefore: null,
  });
  await render("p", "p", ["project:view", "project:edit", "document:approve"]);
  expect(host.textContent).toContain("Previous version");
  expect(host.querySelector('form[aria-label^="Review "]')).toBeNull();
  expect(
    Array.from(host.querySelectorAll("button")).some(
      (button) => button.textContent === "Upload new version",
    ),
  ).toBe(false);
});

it("submits a current-version review through the scoped write boundary", async () => {
  vi.mocked(documentRequest).mockResolvedValue({
    items: [
      {
        id: "latest",
        projectId: "p",
        groupId: "g",
        version: 2,
        title: "Agreement",
        filename: "agreement.pdf",
        contentType: "application/pdf",
        bytes: 100,
        status: "Pending",
        reviewNote: null,
        downloadPath: "/api/v1/projects/p/documents/latest/file",
        isLatest: true,
      },
    ],
    total: 1,
    nextBefore: null,
  });
  await render("p", "p", ["project:view", "document:approve"]);
  const feedback = host.querySelector("textarea")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )!.set!.call(feedback, "Current version reviewed");
    feedback.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const form = host.querySelector(
    'form[aria-label="Review Agreement version 2"]',
  )!;
  await act(async () => {
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  });
  const call = vi
    .mocked(documentRequest)
    .mock.calls.find((args) => args[1] === "/latest/review");
  expect(call).toHaveLength(4);
  expect(call?.[0]).toBe("p");
  expect(call?.[3]).toMatchObject({
    method: "PATCH",
    body: JSON.stringify({
      status: "Approved",
      note: "Current version reviewed",
    }),
  });
});
