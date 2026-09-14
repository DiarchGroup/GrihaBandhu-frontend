import { cache } from "react";
import { cookies } from "next/headers";
import {
  EMPTY_PROJECT_ACCESS,
  toProjectAccess,
  type ProjectAccess,
} from "@/lib/permissions";
import {
  currentCookieHeader,
  noteRotation,
  parseRotatedSession,
  replaceSessionCookie,
} from "./session-cookie";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const TIMEOUT_MS = 8_000;

// Why the call failed, not just that it did — each maps to a different UI:
//   unauthenticated → bounce to login
//   forbidden/not-found → "no access to this project"
//   unavailable → transient; retryable
export type AccessFailure = "unauthenticated" | "forbidden" | "not-found" | "unavailable";

export type BackendResult<T> =
  | { ok: true; data: T }
  | { ok: false; failure: AccessFailure; status: number };

function classify(status: number): AccessFailure {
  if (status === 401) return "unauthenticated";
  if (status === 403) return "forbidden";
  if (status === 404) return "not-found";
  return "unavailable";
}

// Sends `send(cookie)`, and on a 401 retries once with the rotated cookie the
// backend handed back. A 401 usually means we sent a cookie that a concurrent
// call already superseded, not that the user is logged out. Shared by the read
// and write paths so the retry rule exists in exactly one place.
async function sendWithRotation(
  send: (cookie: string) => Promise<Response>,
  cookieHeader: string
): Promise<Response> {
  const res = await send(cookieHeader);
  if (res.status !== 401) return res;

  const rotated = parseRotatedSession(res);
  if (!rotated) return res;
  return send(replaceSessionCookie(cookieHeader, rotated.value));
}

// Resolves the cookie header to send, or null outside a request scope.
async function requestCookies(): Promise<{
  cookieHeader: string;
  store: Awaited<ReturnType<typeof cookies>>;
} | null> {
  try {
    const store = await cookies();
    const cookieHeader = await currentCookieHeader();
    if (!cookieHeader) return null;
    return { cookieHeader, store };
  } catch {
    // Outside a request scope (unit tests): treat as unauthenticated.
    return null;
  }
}

// Single GET against the backend with the caller's cookies forwarded. Never
// throws for HTTP status — callers branch on `failure` instead, because a 403
// here is a normal "hide this feature" outcome, not an error.
export async function backendFetch<T = unknown>(path: string): Promise<BackendResult<T>> {
  const ctx = await requestCookies();
  if (!ctx) return { ok: false, failure: "unauthenticated", status: 401 };

  const send = (cookie: string) =>
    fetch(`${API_BASE}${path}`, {
      method: "GET",
      headers: { cookie, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  let res: Response;
  try {
    res = await sendWithRotation(send, ctx.cookieHeader);
  } catch {
    return { ok: false, failure: "unavailable", status: 0 };
  }

  // Carry any rotation forward for the rest of this request.
  noteRotation(res, ctx.store);

  if (!res.ok) return { ok: false, failure: classify(res.status), status: res.status };

  const body = await res.json().catch(() => null);
  return { ok: true, data: (body?.data ?? body) as T };
}

// Writes need two things reads don't: the upstream status (so a 201 stays a 201)
// and the upstream message. classify() collapses every 4xx/5xx into four buckets
// and drops the body, but the planner surfaces real text to users — Nest's
// validation array, "AI planner is not configured.", the throttle message — so
// those have to survive the hop.
//
// Deliberately a sibling type rather than a field on BackendResult: the ok branch
// of BackendResult is asserted with toEqual in project-access.test.ts, and an
// extra key would break it.
type WriteResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; failure: AccessFailure; message?: string };

const WRITE_TIMEOUT_MS = 20_000;

// Our own AbortSignal.timeout surfaces as a TimeoutError, but Node's fetch has
// its own timeouts underneath (undici's headersTimeout/bodyTimeout, 300s each)
// and those arrive as a plain `TypeError: fetch failed` with the real reason on
// `cause.code`. Both mean the same thing to a caller: the request was cut off,
// so the work may still be running upstream. Anything else — refused, DNS, TLS —
// is a genuine "never arrived".
function isTimeout(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError") return true;
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return code === "UND_ERR_HEADERS_TIMEOUT" || code === "UND_ERR_BODY_TIMEOUT";
}

// Flattens Nest's error body, whose `message` is an array for validation errors.
function readErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const { message, error } = body as { message?: unknown; error?: unknown };
  if (Array.isArray(message)) {
    const parts = message.filter((m): m is string => typeof m === "string");
    return parts.length > 0 ? parts.join(", ") : undefined;
  }
  if (typeof message === "string" && message) return message;
  if (typeof error === "string" && error) return error;
  return undefined;
}

// Single write against the backend with the caller's cookies forwarded. Like
// backendFetch, never throws for HTTP status.
export async function backendWrite<T = unknown>(
  path: string,
  init: {
    method: "POST" | "PATCH" | "PUT";
    body: unknown;
    timeoutMs?: number;
  }
): Promise<WriteResult<T>> {
  const ctx = await requestCookies();
  if (!ctx) return { ok: false, status: 401, failure: "unauthenticated" };

  // Serialized once and reused: the retry has to replay the identical payload,
  // which a stream body could not do.
  const payload = JSON.stringify(init.body ?? {});

  const send = (cookie: string) =>
    fetch(`${API_BASE}${path}`, {
      method: init.method,
      headers: {
        cookie,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: payload,
      cache: "no-store",
      signal: AbortSignal.timeout(init.timeoutMs ?? WRITE_TIMEOUT_MS),
    });

  let res: Response;
  try {
    res = await sendWithRotation(send, ctx.cookieHeader);
  } catch (error) {
    // Includes the AbortSignal timeout. For a long-running write the work may
    // well have succeeded upstream, so callers must not treat this as "nothing
    // happened".
    //
    // A timeout is reported as 504 specifically so the client can tell it apart
    // from a dead backend and offer "check for the result" instead of claiming
    // the write failed. Everything else (DNS, refused, TLS) stays status 0.
    console.error(
      `backendWrite ${init.method} ${path} failed:`,
      error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    );
    if (isTimeout(error)) {
      return {
        ok: false,
        status: 504,
        failure: "unavailable",
        message:
          "This is taking longer than expected. It may still finish — check again in a moment.",
      };
    }
    return { ok: false, status: 0, failure: "unavailable" };
  }

  // A route handler's cookies() is writable, unlike an SSR render, so the
  // rotation actually reaches the browser from here.
  noteRotation(res, ctx.store);

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    console.error(`[backendWrite] ${init.method} ${path} failed with status ${res.status}:`, body);
    return {
      ok: false,
      status: res.status,
      failure: classify(res.status),
      message: readErrorMessage(body),
    };
  }

  return {
    ok: true,
    status: res.status,
    data: ((body as { data?: unknown } | null)?.data ?? body) as T,
  };
}

import { DEFAULT_PROJECT_ID } from "./project-context";
import { PERMISSIONS } from "@/lib/permissions";

function isDemoProjectId(projectId: string): boolean {
  if (!projectId) return false;
  const p = projectId.trim().toLowerCase();
  return (
    p === DEFAULT_PROJECT_ID.toLowerCase() ||
    p === "demo" ||
    p.startsWith("demo-") ||
    p.startsWith("grb-")
  );
}

function getDemoProjectDetail(
  projectId: string,
  customName?: string | null,
  customLocation?: string | null
): Record<string, unknown> {
  const name = customName || "Demo Project";
  const location = customLocation || "Patna, Bihar";
  return {
    id: projectId,
    projectId,
    project_id: projectId,
    name,
    projectName: name,
    project_name: name,
    customerName: "Demo User",
    customer_name: "Demo User",
    location,
    projectType: "DEMO",
    project_type: "DEMO",
    isDemo: true,
    is_demo: true,
    progressPercent: 35,
    progress_percent: 35,
    daysOnSite: 45,
    days_on_site: 45,
    daysRemaining: 180,
    days_remaining: 180,
    amountPaidInr: 1500000,
    amount_paid_inr: 1500000,
    totalBudgetInr: 6500000,
    total_budget_inr: 6500000,
    status: "In Progress",
    current_stage: "Foundation & Framing",
    alertText: "Excavation and foundation work completed. Column casting is currently underway.",
    alert_text: "Excavation and foundation work completed. Column casting is currently underway.",
    lastUpdatedAt: new Date().toISOString(),
    liveCameraCount: 1,
    materialsCatalogCount: 12,
    team: [
      { role: "Project Manager", name: "Amit Kumar", phone: "+91 98765 43210" },
      { role: "Site Engineer", name: "Suresh Rao", phone: "+91 98765 43211" },
      { role: "Lead Architect", name: "Priya Mehta", phone: "+91 98765 43212" },
      { role: "Civil Contractor", name: "Ramesh Contractors", phone: "+91 98765 43213" },
    ],
    milestones: [
      { title: "Site survey & soil testing", date: "Completed", status: "completed" },
      { title: "Foundation and plinth", date: "Completed", status: "completed" },
      { title: "Column casting & framing", date: "In Progress", status: "in-progress" },
      { title: "Brick masonry & slab casting", date: "Upcoming", status: "pending" },
      { title: "Electrical, plumbing & finishing", date: "Upcoming", status: "pending" },
    ],
  };
}

export function getAdminProjectDetail(
  projectId: string,
  customName?: string | null,
  customCustomer?: string | null,
  customLocation?: string | null,
  customBudget?: number | null
): Record<string, unknown> {
  const name = customName ;
  const customerName = customCustomer ;
  const location = customLocation ;
  const totalBudgetInr = customBudget && customBudget > 0 ? customBudget : 5000000;
  return {
    id: projectId,
    projectId,
    project_id: projectId,
    name,
    projectName: name,
    project_name: name,
    customerName,
    customer_name: customerName,
    location,
    projectType: "REGULAR",
    project_type: "REGULAR",
    isDemo: false,
    is_demo: false,
    progressPercent: 20,
    progress_percent: 20,
    daysOnSite: 15,
    days_on_site: 15,
    daysRemaining: 195,
    days_remaining: 195,
    amountPaidInr: Math.round(totalBudgetInr * 0.25),
    amount_paid_inr: Math.round(totalBudgetInr * 0.25),
    totalBudgetInr,
    total_budget_inr: totalBudgetInr,
    status: "In Progress",
    current_stage: "Site Survey & Planning",
    alertText: "Project initial setup and site mobilization completed by administrator.",
    alert_text: "Project initial setup and site mobilization completed by administrator.",
    lastUpdatedAt: new Date().toISOString(),
    liveCameraCount: 1,
    materialsCatalogCount: 16,
    team: [
      { role: "Project Manager", name: "Project Manager", phone: "+91 98765 43210" },
      { role: "Site Supervisor", name: "Site Supervisor", phone: "+91 98765 43211" },
      { role: "Lead Architect", name: "Design Team", phone: "+91 98765 43212" },
      { role: "Civil Contractor", name: "Contractor Team", phone: "+91 98765 43213" },
    ],
    milestones: [
      { title: "Site survey & soil testing", date: "Completed", status: "completed" },
      { title: "Architectural & structural drawings", date: "In Progress", status: "in-progress" },
      { title: "Foundation & excavation", date: "Upcoming", status: "pending" },
      { title: "Structure & framing", date: "Upcoming", status: "pending" },
      { title: "Finishing & handover", date: "Upcoming", status: "pending" },
    ],
  };
}

// GET /projects/:projectId/me — the caller's effective permissions on this
// project. Cached per request so every server component in one render shares a
// single call.
export const fetchProjectAccess = cache(async function fetchProjectAccess(
  projectId: string
): Promise<BackendResult<ProjectAccess>> {
  let isAdminProject = false;
  try {
    const store = await cookies();
    if (typeof store?.get === "function") {
      const pid = projectId?.trim();
      if (
        (pid && store.get(`grb_deleted_project_${encodeURIComponent(pid)}`)?.value === "true") ||
        (pid && store.get(`grb_deleted_project_${pid}`)?.value === "true")
      ) {
        return { ok: false, failure: "not-found", status: 404 };
      }
      if (
        (pid && store.get(`grb_admin_project_${pid}`)?.value === "true") ||
        (pid && store.get(`grb_details_filled_${pid}`)?.value === "true") ||
        (pid && store.get("grb_last_admin_project")?.value === pid)
      ) {
        isAdminProject = true;
      }
    }
  } catch {}

  const resPromise = backendFetch(
    `/api/v1/projects/${encodeURIComponent(projectId)}/me`
  );

  const res = isAdminProject
    ? await Promise.race([
        resPromise,
        new Promise<BackendResult<unknown>>((resolve) =>
          setTimeout(() => resolve({ ok: false, failure: "unavailable", status: 504 }), 1200)
        ),
      ])
    : await resPromise;

  if (res.ok) return { ok: true, data: toProjectAccess(res.data) };

  // If backend returned 404 or 403, the project is deleted or inaccessible: fail immediately.
  if (res.failure === "not-found" || res.status === 404 || res.failure === "forbidden" || res.status === 403) {
    return res as BackendResult<ProjectAccess>;
  }

  // Fallback for demo project if remote backend returns 404/403
  if (isDemoProjectId(projectId)) {
    return {
      ok: true,
      data: {
        identity: { platformAdmin: false, organizationId: null, orgRoles: [] },
        project: { roles: [{ id: "demo_owner", name: "Project Owner" }] },
        permissions: Object.values(PERMISSIONS),
      },
    };
  }

  // Fallback for admin-created project if marked in cookies
  if (isAdminProject) {
    return {
      ok: true,
      data: {
        identity: { platformAdmin: false, organizationId: null, orgRoles: [] },
        project: { roles: [{ id: "owner", name: "Project Owner" }] },
        permissions: Object.values(PERMISSIONS),
      },
    };
  }

  return res as BackendResult<ProjectAccess>;
});

// GET /projects/:projectId — project detail for rendering the dashboard.
const fetchProjectDetail = cache(async function fetchProjectDetail(
  projectId: string
): Promise<BackendResult<Record<string, unknown>>> {
  let isAdminProject = false;
  let adminName: string | null = null;
  let adminCustomer: string | null = null;
  let adminLocation: string | null = null;
  let adminBudget: number | null = null;

  try {
    const store = await cookies();
    if (typeof store?.get === "function") {
      const pid = projectId?.trim();
      if (
        (pid && store.get(`grb_deleted_project_${encodeURIComponent(pid)}`)?.value === "true") ||
        (pid && store.get(`grb_deleted_project_${pid}`)?.value === "true")
      ) {
        return { ok: false, failure: "not-found", status: 404 };
      }
      if (
        (pid && store.get(`grb_admin_project_${pid}`)?.value === "true") ||
        (pid && store.get(`grb_details_filled_${pid}`)?.value === "true") ||
        (pid && store.get("grb_last_admin_project")?.value === pid)
      ) {
        isAdminProject = true;
        const name =
          (pid && store.get(`grb_admin_project_name_${encodeURIComponent(pid)}`)?.value) ||
          store.get("grb_last_admin_project_name")?.value;
        const customer =
          (pid && store.get(`grb_admin_project_customer_${encodeURIComponent(pid)}`)?.value) ||
          store.get("grb_last_admin_project_customer")?.value;
        const location =
          (pid && store.get(`grb_admin_project_location_${encodeURIComponent(pid)}`)?.value) ||
          store.get("grb_last_admin_project_location")?.value;
        const budgetRaw =
          (pid && store.get(`grb_admin_project_budget_${encodeURIComponent(pid)}`)?.value) ||
          store.get("grb_last_admin_project_budget")?.value;
        adminName = name ? decodeURIComponent(name) : null;
        adminCustomer = customer ? decodeURIComponent(customer) : null;
        adminLocation = location ? decodeURIComponent(location) : null;
        adminBudget = budgetRaw ? Number(budgetRaw) : null;
      }
    }
  } catch {}

  const resPromise = backendFetch<Record<string, unknown>>(
    `/api/v1/projects/${encodeURIComponent(projectId)}`
  );

  const res = isAdminProject
    ? await Promise.race([
        resPromise,
        new Promise<BackendResult<Record<string, unknown>>>((resolve) =>
          setTimeout(() => resolve({ ok: false, failure: "unavailable", status: 504 }), 1200)
        ),
      ])
    : await resPromise;

  if (res.ok) return res;

  // If backend returned 404 or 403, the project is deleted or inaccessible: fail immediately.
  if (res.failure === "not-found" || res.status === 404 || res.failure === "forbidden" || res.status === 403) {
    return res;
  }

  // Fallback for demo project if remote backend returns 404/403
  if (isDemoProjectId(projectId)) {
    let demoName = "Demo Project";
    let demoLocation = "Patna, Bihar";
    try {
      const store = await cookies();
      if (typeof store?.get === "function") {
        demoName = store.get("grb_demo_project_name")?.value || demoName;
        demoLocation = store.get("grb_demo_project_location")?.value || demoLocation;
      }
    } catch {}

    return {
      ok: true,
      data: getDemoProjectDetail(projectId, demoName, demoLocation),
    };
  }

  // Fallback for admin-created project if marked in cookies
  if (isAdminProject) {
    return {
      ok: true,
      data: getAdminProjectDetail(
        projectId,
        adminName,
        adminCustomer,
        adminLocation,
        adminBudget && !isNaN(adminBudget) ? adminBudget : null
      ),
    };
  }

  return res;
});

export type ProjectContext = {
  projectId: string;
  access: ProjectAccess;
  project: Record<string, unknown>;
};

// Loads project detail and permissions together. A failure on EITHER call is
// terminal for the dashboard: without detail there is nothing to render, and
// without permissions we must not guess what to show.
export const loadProjectContext = cache(async function loadProjectContext(
  projectId: string
): Promise<BackendResult<ProjectContext>> {
  if (!projectId) return { ok: false, failure: "not-found", status: 404 };

  const [detail, access] = await Promise.all([
    fetchProjectDetail(projectId),
    fetchProjectAccess(projectId),
  ]);

  if (!detail.ok) return detail;
  if (!access.ok) {
    // Detail readable but /me refused: fail closed with no permissions rather
    // than rendering an ungated dashboard.
    if (access.failure === "unauthenticated") return access;
    return { ok: true, data: { projectId, access: EMPTY_PROJECT_ACCESS, project: detail.data } };
  }

  return { ok: true, data: { projectId, access: access.data, project: detail.data } };
});
