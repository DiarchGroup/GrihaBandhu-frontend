import type { PlannerJob } from "./jobs";
export function plannerJobSummary(jobs: PlannerJob[], now = Date.now()) {
  const queued = jobs.filter((job) => job.status === "QUEUED");
  const timestamps = queued
    .map((job) => Date.parse(job.createdAt))
    .filter((value) => Number.isFinite(value));
  return {
    queued: queued.length,
    running: jobs.filter((job) => job.status === "RUNNING").length,
    uncertain: jobs.filter((job) => job.status === "UNCERTAIN").length,
    recentFailed: jobs.filter((job) => job.status === "FAILED").length,
    oldestQueuedMinutes: timestamps.length
      ? Math.floor(Math.max(0, now - Math.min(...timestamps)) / 60_000)
      : null,
  };
}
