import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { toProjectAccess } from "@/lib/permissions";
import { fetchProjectResource, FORBIDDEN } from "@/lib/client/project-data";
import {
  fetchPlannerSessions,
  fetchPlannerSession,
} from "@/features/ai-planner/lib/api";
import FloorPlansTab from "./FloorPlansTab";
vi.mock("@/lib/client/project-data", async (load) => ({
  ...(await load<typeof import("@/lib/client/project-data")>()),
  fetchProjectResource: vi.fn(),
}));
vi.mock("@/features/ai-planner/lib/api", async (load) => ({
  ...(await load<typeof import("@/features/ai-planner/lib/api")>()),
  fetchPlannerSessions: vi.fn(),
  fetchPlannerSession: vi.fn(),
}));
let host: HTMLDivElement;
let root: Root;
let client: QueryClient;
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.mocked(fetchProjectResource).mockImplementation(async (_id, resource) =>
    resource === "me" ? { permissions: ["project:view", "drawing:view"] } : [],
  );
  vi.mocked(fetchPlannerSessions).mockResolvedValue([]);
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  host.remove();
});
async function render(node = <FloorPlansTab projectId="target" />) {
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>{node}</QueryClientProvider>,
    ),
  );
}
async function settled(assertion: () => void) {
  await vi.waitFor(
    async () => {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      assertion();
    },
    { timeout: 2000 },
  );
}
async function click(text: string) {
  const button = [...host.querySelectorAll("button")].find(
    (row) => row.textContent === text,
  )!;
  expect(button).toBeTruthy();
  await act(async () => button.click());
}
it("renders real revision requests and empty plans outside an enclosing project provider", async () => {
  await render();
  await settled(() =>
    expect(host.textContent).toContain("No floor plans have been generated"),
  );
  expect(host.textContent).toContain("No revision requests yet");
  expect(fetchProjectResource).toHaveBeenCalledWith("target", "me");
});
it("rechecks the target and does not borrow a different project's review grant", async () => {
  await render(
    <ProjectAccessProvider
      projectId="other"
      access={toProjectAccess({
        permissions: ["drawing:view", "drawing:review_revision"],
      })}
    >
      <FloorPlansTab projectId="target" />
    </ProjectAccessProvider>,
  );
  await settled(() =>
    expect(host.textContent).toContain("No floor plans have been generated"),
  );
  expect(host.textContent).toContain("Track your submitted requests");
  expect(host.textContent).not.toContain("share feedback with the homeowner");
  expect(
    vi.mocked(fetchProjectResource).mock.calls.every(([id]) => id === "target"),
  ).toBe(true);
});
it("does not request plans or revisions when the target denies access", async () => {
  vi.mocked(fetchProjectResource).mockResolvedValue(FORBIDDEN);
  await render();
  await settled(() =>
    expect(host.textContent).toContain("Floor-plan access is unavailable"),
  );
  expect(fetchPlannerSessions).not.toHaveBeenCalled();
  expect(fetchProjectResource).toHaveBeenCalledTimes(1);
});
it("retains an access failure until explicit retry confirms permissions", async () => {
  vi.mocked(fetchProjectResource).mockRejectedValueOnce(
    new Error("Access lookup interrupted"),
  );
  await render();
  await settled(() =>
    expect(host.textContent).toContain("Access lookup interrupted"),
  );
  expect(fetchPlannerSessions).not.toHaveBeenCalled();
  await click("Retry floor-plan access");
  await settled(() =>
    expect(host.textContent).toContain("No floor plans have been generated"),
  );
});
it("distinguishes a failed session list from an empty library and retries", async () => {
  vi.mocked(fetchPlannerSessions)
    .mockRejectedValueOnce(new Error("Sessions unavailable"))
    .mockResolvedValue([]);
  await render();
  await settled(() =>
    expect(host.textContent).toContain("Couldn't load floor plans"),
  );
  expect(host.textContent).not.toContain("No floor plans have been generated");
  await click("Retry floor plans");
  await settled(() =>
    expect(host.textContent).toContain("No floor plans have been generated"),
  );
});
it("distinguishes a failed saved plan from missing drawings and restores it on retry", async () => {
  vi.mocked(fetchPlannerSessions).mockResolvedValue([
    {
      id: "saved",
      createdAt: "2026-11-01",
      summary: "Saved",
      hasPlan: true,
      drawingCount: 0,
      messageCount: 0,
    },
  ]);
  vi.mocked(fetchPlannerSession)
    .mockRejectedValueOnce(new Error("Read interrupted"))
    .mockResolvedValue({
      sessionId: "saved",
      preferences: {},
      messages: [],
      plan: {
        summary: "Saved",
        rooms: [{ name: "Recorded kitchen", size: "10 x 12", floor: "Ground" }],
        floors: ["Ground"],
        drawings: [],
        extraInfo: "",
        estimatedCost: "",
        vastuScore: "",
        nextStep: "",
      },
    });
  await render();
  await settled(() =>
    expect(host.textContent).toContain("Couldn't load the saved plan"),
  );
  expect(host.textContent).not.toContain("This plan has no rendered drawings");
  await click("Retry saved plan");
  await settled(() => expect(host.textContent).toContain("Recorded kitchen"));
  expect(host.textContent).toContain("This plan has no rendered drawings");
});
