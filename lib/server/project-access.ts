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
          "This is taking longer than expected. It may still finish - check again in a moment.",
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

// GET /projects/:projectId/me — the caller's effective permissions on this
// project. Cached per request so every server component in one render shares a
// single call.
export const fetchProjectAccess = cache(async function fetchProjectAccess(
  projectId: string
): Promise<BackendResult<ProjectAccess>> {
  const res = await backendFetch(`/api/v1/projects/${encodeURIComponent(projectId)}/me`);
  if (res.ok) return { ok: true, data: toProjectAccess(res.data) };
  return res;
});

// Project facts always come from the backend, including demo projects.
const fetchProjectDetail = cache(async function fetchProjectDetail(
  projectId: string
): Promise<BackendResult<Record<string, unknown>>> {
  return backendFetch(`/api/v1/projects/${encodeURIComponent(projectId)}`);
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
