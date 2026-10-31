import { z } from "zod";
import { DRAWING_TYPES } from "./drawing-types";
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
  const job = plannerJobSchema.parse(
    await writeProjectResource(
      projectId,
      `ai-planner/jobs/${encodeURIComponent(id)}/close`,
      {},
    ),
  );
  if (job.status === "CANCELLED") clearPendingForJob(projectId, id);
  return job;
}
type PendingAttempt = { signature: string; requestKey: string; jobId?: string };
const pendingSchema = z.object({
  signature: z.string().regex(/^[a-f0-9]{64}$/),
  requestKey: z.string().uuid(),
  jobId: z.string().uuid().optional(),
});
const pending = new Map<string, PendingAttempt>();
const storageKey = (projectId: string, kind: string) =>
  `grb-planner-job:${projectId}:${kind}`;
function storedKeys(projectId: string) {
  const prefixes = ["generate", "drawings"].map((kind) =>
    storageKey(projectId, kind),
  );
  const keys = new Set(
    [...pending.keys()].filter((key) =>
      prefixes.some((prefix) => key === prefix || key.startsWith(`${prefix}:`)),
    ),
  );
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (
          key &&
          prefixes.some(
            (prefix) => key === prefix || key.startsWith(`${prefix}:`),
          )
        )
          keys.add(key);
      }
    } catch {}
  }
  return keys;
}
function readPending(key: string) {
  if (pending.has(key)) return pending.get(key);
  if (typeof window !== "undefined") {
    try {
      const parsed = pendingSchema.safeParse(
        JSON.parse(sessionStorage.getItem(key) ?? "null"),
      );
      if (parsed.success) return parsed.data;
    } catch {}
  }
  return undefined;
}
function savePending(key: string, value: PendingAttempt) {
  pending.set(key, value);
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }
}
function forgetPending(key: string, requestKey?: string) {
  if (requestKey && readPending(key)?.requestKey !== requestKey) return;
  pending.delete(key);
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(key);
    } catch {}
  }
}
export function clearPlannerPending(projectId: string) {
  for (const key of storedKeys(projectId)) forgetPending(key);
}
function clearPendingForJob(projectId: string, id: string) {
  for (const key of storedKeys(projectId))
    if (readPending(key)?.jobId === id) forgetPending(key);
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, canonical(item)]),
    );
  return value;
}
async function attempt(projectId: string, kind: string, input: unknown) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(canonical(input))),
  );
  const signature = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const baseKey = storageKey(projectId, kind);
  const key = `${baseKey}:${signature}`;
  let current = readPending(key);
  // Migrate an existing tab's old single-attempt record without changing its UUID.
  const legacy = readPending(baseKey);
  if (!current && legacy?.signature === signature) {
    current = legacy;
    forgetPending(baseKey);
  }
  current ??= { signature, requestKey: crypto.randomUUID() };
  savePending(key, current);
  return { key, ...current };
}
function uncertainResult() {
  const error = new Error(
    "The saved planner result was incomplete or did not match this request. Check saved work before starting another job.",
  );
  error.name = "PlannerJobUncertain";
  return error;
}
const drawingResultSchema = z.object({
  id: z.string().trim().min(1),
  floor: z.string().trim().min(1),
  drawingType: z.enum(DRAWING_TYPES),
  url: z.string().min(1),
  contentType: z.literal("image/png"),
  bytes: z.number().int().positive(),
});
const planResultSchema = z.object({
  sessionId: z.string().trim().min(1),
  result: z
    .object({
      summary: z.string(),
      rooms: z.array(
        z.object({
          name: z.string().trim().min(1),
          size: z.string(),
          floor: z.string(),
        }),
      ),
      floors: z.array(z.string().trim().min(1)),
      extraInfo: z.string().optional(),
      estimatedCost: z.string().optional(),
      vastuScore: z.string().optional(),
      nextStep: z.string().optional(),
      floorPlans: z.array(drawingResultSchema).optional(),
    })
    .refine(
      (plan) =>
        !!plan.summary.trim() ||
        plan.rooms.length > 0 ||
        plan.floors.length > 0,
    ),
});
function validDrawingPath(
  projectId: string,
  drawing: z.infer<typeof drawingResultSchema>,
) {
  return (
    drawing.url ===
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/images/${encodeURIComponent(drawing.id)}`
  );
}
function validateCompletedResult(projectId: string, job: PlannerJob) {
  if (job.projectId !== projectId || !job.sessionId.trim())
    throw uncertainResult();
  if (job.kind === "GENERATE") {
    const parsed = planResultSchema.safeParse(job.result);
    if (
      !parsed.success ||
      parsed.data.sessionId !== job.sessionId ||
      parsed.data.result.floorPlans?.some(
        (drawing) => !validDrawingPath(projectId, drawing),
      )
    )
      throw uncertainResult();
    return parsed.data;
  }
  const parsed = drawingResultSchema.safeParse(job.result);
  if (!parsed.success || !validDrawingPath(projectId, parsed.data))
    throw uncertainResult();
  return parsed.data;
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
    try {
      const latest = await fetchPlannerJob(projectId, job.id);
      if (
        latest.id !== initial.id ||
        latest.projectId !== projectId ||
        latest.sessionId !== initial.sessionId ||
        latest.kind !== initial.kind
      )
        throw uncertainResult();
      job = latest;
    } catch (error) {
      if (signal?.aborted) throw error;
      const uncertain = new Error(
        "Couldn't confirm planner job status. Your saved job may still finish; check saved work before trying again.",
      );
      uncertain.name = "PlannerJobUncertain";
      throw uncertain;
    }
  }
  if (job.status === "SUCCEEDED") {
    return validateCompletedResult(projectId, job);
  }
  const error = new Error(
    job.status === "UNCERTAIN"
      ? "The worker was interrupted or the provider outcome is uncertain. Check saved work before starting another job."
      : job.status === "CANCELLED"
        ? "This planner job was closed."
        : "This planner job could not complete. Check its saved work and preferences.",
  );
  error.name =
    job.status === "UNCERTAIN"
      ? "PlannerJobUncertain"
      : job.status === "CANCELLED"
        ? "PlannerJobCancelled"
        : "PlannerJobFailed";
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
    if (error instanceof z.ZodError) {
      const uncertain = new Error(
        "The server did not confirm a planner job. Check recent jobs before starting another run.",
      );
      uncertain.name = "PlannerJobUncertain";
      throw uncertain;
    }
    if (
      error instanceof Error &&
      /unavailable|failed|timed out|fetch|confirm|503|504/i.test(error.message)
    )
      error.name = "PlannerJobUncertain";
    throw error;
  }
  const expectedKind = kind === "generate" ? "GENERATE" : "DRAWING";
  const requestInput =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  if (
    job.projectId !== projectId ||
    job.kind !== expectedKind ||
    (typeof requestInput.sessionId === "string" &&
      requestInput.sessionId !== job.sessionId)
  )
    throw uncertainResult();
  savePending(request.key, {
    signature: request.signature,
    requestKey: request.requestKey,
    jobId: job.id,
  });
  onAccepted?.(job);
  try {
    const result = await waitForPlannerJob(projectId, job, signal);
    if (kind === "drawings") {
      const drawing = drawingResultSchema.parse(result);
      if (
        (typeof requestInput.floor === "string" &&
          drawing.floor !== requestInput.floor) ||
        (typeof requestInput.drawingType === "string" &&
          drawing.drawingType !== requestInput.drawingType)
      )
        throw uncertainResult();
    }
    forgetPending(request.key, request.requestKey);
    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      ["PlannerJobFailed", "PlannerJobCancelled"].includes(error.name)
    )
      forgetPending(request.key, request.requestKey);
    throw error;
  }
}
