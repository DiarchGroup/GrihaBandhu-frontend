import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { toProjectAccess } from "@/lib/permissions";
import { fetchPlannerJobs } from "../lib/jobs";
import { usePlanner } from "./use-planner";
import {
  fetchPlannerSession,
  fetchPlannerSessions,
  postPlannerGenerate,
} from "../lib/api";

vi.mock("../lib/api", () => ({
  fetchPlannerSession: vi.fn(),
  fetchPlannerSessions: vi.fn(),
  postPlannerGenerate: vi.fn(),
  postPlannerChat: vi.fn(),
  postPlannerDrawing: vi.fn(),
}));
vi.mock("../lib/jobs", () => ({
  fetchPlannerJobs: vi.fn(),
  fetchPlannerJob: vi.fn(),
  waitForPlannerJob: vi.fn(),
  clearPlannerPending: vi.fn(),
}));
let root: Root;
let host: HTMLDivElement;
let current: ReturnType<typeof usePlanner>;
let client: QueryClient;
const plan = {
  summary: "Saved villa",
  rooms: [],
  floors: [],
  drawings: [],
} as unknown as NonNullable<ReturnType<typeof usePlanner>["plan"]>;
const detail = { sessionId: "s1", plan, messages: [], preferences: {} };
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
function Probe() {
  current = usePlanner();
  return null;
}
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
  });
}
async function mount() {
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <ProjectAccessProvider
          projectId="p1"
          access={toProjectAccess({
            permissions: ["project:view", "drawing:view"],
          })}
        >
          <Probe />
        </ProjectAccessProvider>
      </QueryClientProvider>,
    );
  });
  await settle();
}
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  vi.mocked(fetchPlannerJobs).mockResolvedValue([]);
  vi.mocked(fetchPlannerSessions).mockResolvedValue([]);
  vi.mocked(fetchPlannerSession).mockResolvedValue(detail as never);
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  host.remove();
});

describe("planner interruption and restoration", () => {
  it("does not hydrate a late saved plan over a new interview answer", async () => {
    const pending = deferred<Awaited<ReturnType<typeof fetchPlannerSession>>>();
    vi.mocked(fetchPlannerSessions).mockResolvedValue([
      { id: "s1", hasPlan: true },
    ] as never);
    vi.mocked(fetchPlannerSession).mockReturnValue(pending.promise);
    await mount();
    await act(async () => current.answer("bhk", "3 BHK", "3 BHK"));
    await act(async () => pending.resolve(detail as never));
    await settle();
    expect(current.state.answers.bhk).toBe("3 BHK");
    expect(current.plan).toBeNull();
  });
  it("does not reattach a late generation after Clear", async () => {
    const pending = deferred<Awaited<ReturnType<typeof postPlannerGenerate>>>();
    vi.mocked(postPlannerGenerate).mockReturnValue(pending.promise);
    await mount();
    let generation!: Promise<void>;
    await act(async () => {
      generation = current.generate();
    });
    await act(async () => current.clear());
    await act(async () => {
      pending.resolve({ sessionId: "s1", plan } as never);
      await generation;
    });
    expect(current.plan).toBeNull();
    expect(current.state.phase).toBe("gathering");
  });
  it("blocks repeated generation while a request is pending", async () => {
    const pending = deferred<Awaited<ReturnType<typeof postPlannerGenerate>>>();
    vi.mocked(postPlannerGenerate).mockReturnValue(pending.promise);
    await mount();
    let generation!: Promise<void>;
    await act(async () => {
      generation = current.generate();
      void current.generate();
    });
    expect(postPlannerGenerate).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve({ sessionId: "s1", plan } as never);
      await generation;
    });
  });
  it("explicit Check restores even an unchanged cached detail", async () => {
    vi.mocked(fetchPlannerSessions).mockResolvedValue([
      { id: "s1", hasPlan: true },
    ] as never);
    await mount();
    expect(current.plan).toEqual(plan);
    await act(async () => current.clear());
    await act(async () => current.checkForPlan());
    expect(current.plan).toEqual(plan);
    expect(postPlannerGenerate).not.toHaveBeenCalled();
  });
  it("exposes failed restoration and allows recovery without generating", async () => {
    vi.mocked(fetchPlannerSessions).mockRejectedValueOnce(
      new Error("Planner unavailable"),
    );
    await mount();
    expect(current.restoreError).toBe("Planner unavailable");
    vi.mocked(fetchPlannerSessions).mockResolvedValue([
      { id: "s1", hasPlan: true },
    ] as never);
    await act(async () => current.checkForPlan());
    await settle();
    expect(current.plan).toEqual(plan);
    expect(current.restoreError).toBeNull();
    expect(postPlannerGenerate).not.toHaveBeenCalled();
  });
});

it("restores saved preferences for an explicit new attempt without starting generation", async () => {
  await mount();
  await act(async () =>
    current.restorePreferences({
      bhk: "2",
      floors: 1,
      kitchen: "closed",
      specials: [],
      features: [],
      vastu: "flexible",
    }),
  );
  expect(current.state.sessionId).toBeNull();
  expect(current.state.answers.bhk).toBe("2");
  expect(current.plan).toBeNull();
  expect(postPlannerGenerate).not.toHaveBeenCalled();
});

it.each([true, false])(
  "refreshes both private inbox caches only after a confirmed generation (success=%s)",
  async (success) => {
    const badge = ["notifications", "subject"];
    const inbox = ["notification-pages", "subject"];
    client.setQueryData(badge, { unread: 0 });
    client.setQueryData(inbox, { pages: [] });
    if (success)
      vi.mocked(postPlannerGenerate).mockResolvedValue({
        sessionId: "s1",
        plan,
      } as never);
    else {
      const error = new Error("Unconfirmed result");
      error.name = "PlannerJobUncertain";
      vi.mocked(postPlannerGenerate).mockRejectedValue(error);
    }
    await mount();
    await act(async () => {
      await current.generate();
    });
    expect(client.getQueryState(badge)?.isInvalidated).toBe(success);
    expect(client.getQueryState(inbox)?.isInvalidated).toBe(success);
  },
);
