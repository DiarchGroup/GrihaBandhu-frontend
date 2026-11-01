import { expect, it } from "vitest";
import { plannerJobSummary } from "./job-summary";
import type { PlannerJob } from "./jobs";
it("reports bounded observed states and actual queue age without inventing completion estimates", () => {
  const job = (status: PlannerJob["status"], createdAt: string) =>
    ({ status, createdAt }) as PlannerJob;
  expect(
    plannerJobSummary(
      [
        job("QUEUED", "2026-10-31T12:00:00Z"),
        job("QUEUED", "2026-10-31T12:02:00Z"),
        job("RUNNING", "2026-10-31T12:00:00Z"),
        job("UNCERTAIN", "invalid"),
        job("FAILED", "invalid"),
      ],
      Date.parse("2026-10-31T12:03:00Z"),
    ),
  ).toEqual({
    queued: 2,
    running: 1,
    uncertain: 1,
    recentFailed: 1,
    oldestQueuedMinutes: 3,
  });
  expect(
    plannerJobSummary([job("QUEUED", "invalid")]).oldestQueuedMinutes,
  ).toBeNull();
});
