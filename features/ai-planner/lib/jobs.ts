import { z } from "zod";
import {
  fetchProjectResource,
  isForbidden,
  writeProjectResource,
} from "@/lib/client/project-data";
export const plannerJobSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string(),
  sessionId: z.string(),
  kind: z.enum(["GENERATE", "DRAWING"]),
  status: z.enum([
    "QUEUED",
    "RUNNING",
    "SUCCEEDED",
    "FAILED",
    "UNCERTAIN",
    "CANCELLED",
  ]),
  result: z.unknown().nullable(),
  errorCode: z.string().nullable(),
  createdAt: z.string(),
  finishedAt: z.string().nullable(),
  preferences: z.unknown().nullable(),
});
export type PlannerJob = z.infer<typeof plannerJobSchema>;
export async function fetchPlannerJobs(projectId: string) {
  const raw = await fetchProjectResource<unknown>(projectId, "ai-planner/jobs");
  if (isForbidden(raw)) throw new Error("Planner job access is unavailable.");
  return z.array(plannerJobSchema).parse(raw);
}
export async function fetchPlannerJob(projectId: string, id: string) {
  const raw = await fetchProjectResource<unknown>(
    projectId,
    `ai-planner/jobs/${encodeURIComponent(id)}`,
  );
  if (isForbidden(raw)) throw new Error("Planner job access is unavailable.");
  return plannerJobSchema.parse(raw);
}
export async function closePlannerJob(projectId: string, id: string) {
  return plannerJobSchema.parse(
    await writeProjectResource(
      projectId,
      `ai-planner/jobs/${encodeURIComponent(id)}/close`,
      {},
    ),
  );
}
const pending = new Map<string, { signature: string; requestKey: string }>();
const storageKey = (projectId: string, kind: string) =>
  `grb-planner-job:${projectId}:${kind}`;
export function clearPlannerPending(projectId: string) {
  for (const kind of ["generate", "drawings"]) {
    const key = storageKey(projectId, kind);
    pending.delete(key);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(key);
      } catch {}
    }
  }
}
async function attempt(projectId: string, kind: string, input: unknown) {
  const key = storageKey(projectId, kind);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(input)),
  );
  const signature = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  let current = pending.get(key);
  if (!current && typeof window !== "undefined") {
    try {
      const parsed = z
        .object({ signature: z.string(), requestKey: z.string().uuid() })
        .safeParse(JSON.parse(sessionStorage.getItem(key) ?? "null"));
      if (parsed.success) current = parsed.data;
    } catch {}
  }
  if (!current || current.signature !== signature)
    current = { signature, requestKey: crypto.randomUUID() };
  pending.set(key, current);
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(key, JSON.stringify(current));
    } catch {}
  }
  return { key, ...current };
}
export async function waitForPlannerJob(
  projectId: string,
  initial: PlannerJob,
  signal?: AbortSignal,
): Promise<unknown> {
  let job = initial;
  while (job.status === "QUEUED" || job.status === "RUNNING") {
    signal?.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(timer);
        reject(new DOMException("Stopped waiting", "AbortError"));
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      }, 1000);
      signal?.addEventListener("abort", onAbort, { once: true });
    });
    signal?.throwIfAborted();
    job = await fetchPlannerJob(projectId, job.id);
  }
  if (job.status === "SUCCEEDED") return job.result;
  const error = new Error(
    job.status === "UNCERTAIN"
      ? "The worker was interrupted or the provider outcome is uncertain. Check saved work before starting another job."
      : job.status === "CANCELLED"
        ? "This planner job was closed."
        : "This planner job could not complete. Check its saved work and preferences.",
  );
  if (job.status === "UNCERTAIN") error.name = "PlannerJobUncertain";
  throw error;
}
export async function durablePlannerRequest(
  projectId: string,
  kind: "generate" | "drawings",
  input: unknown,
  signal?: AbortSignal,
  onAccepted?: (job: PlannerJob) => void,
) {
  const request = await attempt(projectId, kind, input);
  let job: PlannerJob;
  try {
    job = plannerJobSchema.parse(
      await writeProjectResource(
        projectId,
        `ai-planner/jobs/${kind}`,
        {
          ...(input as Record<string, unknown>),
          requestKey: request.requestKey,
        },
        { signal },
      ),
    );
  } catch (error) {
    if (
      error instanceof Error &&
      /unavailable|failed|timed out|fetch|confirm|503|504/i.test(error.message)
    )
      error.name = "PlannerJobUncertain";
    throw error;
  }
  onAccepted?.(job);
  const result = await waitForPlannerJob(projectId, job, signal);
  pending.delete(request.key);
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(request.key);
    } catch {}
  }
  return result;
}
