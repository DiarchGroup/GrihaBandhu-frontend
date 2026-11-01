import { beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { postPlannerGenerate, postPlannerDrawing } from "./api";
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn() }));
vi.mock("@/lib/client/project-data", () => ({
  fetchProjectResource: mocks.read,
  writeProjectResource: mocks.write,
  isForbidden: () => false,
}));
import {
  clearPlannerPending,
  closePlannerJob,
  durablePlannerRequest,
  waitForPlannerJob,
  type PlannerJob,
} from "./jobs";
const job: PlannerJob = {
  id: "37bc48f0-9efc-4038-83d5-b7d959b35f0d",
  projectId: "p",
  sessionId: "s",
  kind: "GENERATE",
  status: "SUCCEEDED",
  result: {
    sessionId: "s",
    result: { summary: "Saved plan", rooms: [], floors: [] },
  },
  errorCode: null,
  createdAt: "2026-10-29",
  finishedAt: null,
  preferences: null,
};
const drawingResult = {
  id: "image",
  floor: "Ground",
  drawingType: "floor-plan" as const,
  url: "/api/v1/projects/p/ai-planner/images/image",
  contentType: "image/png",
  bytes: 1,
};
const drawingJob: PlannerJob = {
  ...job,
  kind: "DRAWING",
  result: drawingResult,
};
const preferences = {
  bhk: "2",
  kitchen: "closed",
  specials: [],
  features: [],
  vastu: "flexible",
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("crypto", webcrypto);
  clearPlannerPending("p");
});
describe("durable planner transport", () => {
  it("reuses a request key after an uncertain submission and clears it after confirmed completion", async () => {
    mocks.write.mockRejectedValueOnce(new Error("Upstream unavailable"));
    mocks.write.mockResolvedValue(job);
    await expect(
      durablePlannerRequest("p", "generate", { bhk: "2", budget: "private" }),
    ).rejects.toMatchObject({ name: "PlannerJobUncertain" });
    const first = mocks.write.mock.calls[0][2].requestKey;
    const saved = Object.keys(sessionStorage).filter((key) =>
      key.startsWith("grb-planner-job:p:generate:"),
    );
    expect(saved).toHaveLength(1);
    expect(sessionStorage.getItem(saved[0])).not.toContain("private");
    await expect(
      durablePlannerRequest("p", "generate", { bhk: "2", budget: "private" }),
    ).resolves.toEqual(job.result);
    expect(mocks.write.mock.calls[1][2].requestKey).toBe(first);
    await durablePlannerRequest("p", "generate", {
      bhk: "2",
      budget: "private",
    });
    expect(mocks.write.mock.calls[2][2].requestKey).not.toBe(first);
  });
  it("never replays uncertain or cancelled jobs and stops polling on interruption", async () => {
    await expect(
      waitForPlannerJob("p", { ...job, status: "UNCERTAIN" }),
    ).rejects.toMatchObject({ name: "PlannerJobUncertain" });
    await expect(
      waitForPlannerJob("p", { ...job, status: "CANCELLED" }),
    ).rejects.toThrow("closed");
    const controller = new AbortController();
    const waiting = waitForPlannerJob(
      "p",
      { ...job, status: "RUNNING" },
      controller.signal,
    );
    controller.abort();
    await expect(waiting).rejects.toMatchObject({ name: "AbortError" });
    expect(mocks.write).not.toHaveBeenCalled();
    expect(mocks.read).not.toHaveBeenCalled();
  });
});

it("reuses canonical keys across object order and keeps concurrent pending drawing inputs separate", async () => {
  mocks.write.mockRejectedValue(new Error("Upstream unavailable"));
  await expect(
    durablePlannerRequest("p", "drawings", {
      floor: "Ground",
      drawingType: "floor-plan",
    }),
  ).rejects.toThrow();
  const first = mocks.write.mock.calls[0][2].requestKey;
  await expect(
    durablePlannerRequest("p", "drawings", {
      drawingType: "floor-plan",
      floor: "Ground",
    }),
  ).rejects.toThrow();
  expect(mocks.write.mock.calls[1][2].requestKey).toBe(first);
  await expect(
    durablePlannerRequest("p", "drawings", {
      floor: "First",
      drawingType: "floor-plan",
    }),
  ).rejects.toThrow();
  expect(mocks.write.mock.calls[2][2].requestKey).not.toBe(first);
  await expect(
    durablePlannerRequest("p", "drawings", {
      floor: "Ground",
      drawingType: "floor-plan",
    }),
  ).rejects.toThrow();
  expect(mocks.write.mock.calls[3][2].requestKey).toBe(first);
});
it("clears only a confirmed terminal failure or explicitly closed job, never another pending input", async () => {
  mocks.write
    .mockResolvedValueOnce({ ...drawingJob, status: "FAILED" })
    .mockResolvedValueOnce(drawingJob);
  await expect(
    durablePlannerRequest("p", "drawings", { floor: "Ground" }),
  ).rejects.toMatchObject({ name: "PlannerJobFailed" });
  const first = mocks.write.mock.calls[0][2].requestKey;
  await durablePlannerRequest("p", "drawings", { floor: "Ground" });
  expect(mocks.write.mock.calls[1][2].requestKey).not.toBe(first);
  mocks.write.mockResolvedValueOnce({ ...job, status: "UNCERTAIN" });
  await expect(
    durablePlannerRequest("p", "generate", { bhk: "2" }),
  ).rejects.toMatchObject({ name: "PlannerJobUncertain" });
  const uncertainKey = mocks.write.mock.calls[2][2].requestKey;
  mocks.write.mockResolvedValueOnce({ ...job, status: "CANCELLED" });
  await closePlannerJob("p", job.id);
  mocks.write.mockResolvedValueOnce(job);
  await durablePlannerRequest("p", "generate", { bhk: "2" });
  expect(mocks.write.mock.calls[4][2].requestKey).not.toBe(uncertainKey);
});
it("treats a lost status read as uncertain without issuing a new job", async () => {
  mocks.read.mockRejectedValueOnce(new Error("network failed"));
  await expect(
    waitForPlannerJob("p", { ...job, status: "RUNNING" }),
  ).rejects.toMatchObject({ name: "PlannerJobUncertain" });
  expect(mocks.write).not.toHaveBeenCalled();
});

it.each([
  {},
  { sessionId: "", result: { summary: "Saved", rooms: [], floors: [] } },
  { sessionId: "s", result: {} },
  { sessionId: "s", result: { summary: "", rooms: [], floors: [] } },
  { sessionId: "wrong", result: { summary: "Saved", rooms: [], floors: [] } },
])(
  "keeps malformed completed generation uncertain and reuses its UUID before any new job",
  async (malformed) => {
    mocks.write
      .mockResolvedValueOnce({ ...job, result: malformed })
      .mockResolvedValueOnce({ ...job, result: malformed })
      .mockResolvedValueOnce(job);
    await expect(postPlannerGenerate("p", preferences)).rejects.toMatchObject({
      name: "PlannerJobUncertain",
    });
    const key = mocks.write.mock.calls[0][2].requestKey;
    await expect(postPlannerGenerate("p", preferences)).rejects.toMatchObject({
      name: "PlannerJobUncertain",
    });
    expect(mocks.write.mock.calls[1][2].requestKey).toBe(key);
    await expect(postPlannerGenerate("p", preferences)).resolves.toMatchObject({
      sessionId: "s",
      plan: { summary: "Saved plan" },
    });
    expect(mocks.write.mock.calls[2][2].requestKey).toBe(key);
  },
);
it.each([
  {},
  { ...drawingResult, url: "https://outside.example/image" },
  { ...drawingResult, floor: "Wrong floor" },
  { ...drawingResult, drawingType: "electrical" },
  { ...drawingResult, bytes: 0 },
])(
  "keeps malformed completed drawing uncertain without a null-success callback or a fresh UUID",
  async (malformed) => {
    const input = {
      sessionId: "s",
      floor: "Ground",
      drawingType: "floor-plan" as const,
    };
    mocks.write
      .mockResolvedValueOnce({ ...drawingJob, result: malformed })
      .mockResolvedValueOnce(drawingJob);
    await expect(postPlannerDrawing("p", input)).rejects.toMatchObject({
      name: "PlannerJobUncertain",
    });
    const key = mocks.write.mock.calls[0][2].requestKey;
    await expect(postPlannerDrawing("p", input)).resolves.toMatchObject({
      id: "image",
      floor: "Ground",
      drawingType: "floor-plan",
    });
    expect(mocks.write.mock.calls[1][2].requestKey).toBe(key);
  },
);
it("normalizes a valid completion before legacy envelope coercion can prefer untrusted extra fields", async () => {
  mocks.write.mockResolvedValue({
    ...job,
    result: {
      sessionId: "s",
      result: { summary: "Saved plan", rooms: [], floors: [], result: {} },
      data: {},
    },
  });
  await expect(postPlannerGenerate("p", preferences)).resolves.toMatchObject({
    sessionId: "s",
    plan: { summary: "Saved plan" },
  });
});
