import { beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn() }));
vi.mock("@/lib/client/project-data", () => ({
  fetchProjectResource: mocks.read,
  writeProjectResource: mocks.write,
  isForbidden: () => false,
}));
import {
  clearPlannerPending,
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
  result: { saved: true },
  errorCode: null,
  createdAt: "2026-10-29",
  finishedAt: null,
  preferences: null,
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
    expect(sessionStorage.getItem("grb-planner-job:p:generate")).not.toContain(
      "private",
    );
    await expect(
      durablePlannerRequest("p", "generate", { bhk: "2", budget: "private" }),
    ).resolves.toEqual({ saved: true });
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
