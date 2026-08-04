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

// Single GET against the backend with the caller's cookies forwarded. Never
// throws for HTTP status — callers branch on `failure` instead, because a 403
// here is a normal "hide this feature" outcome, not an error.
export async function backendFetch<T = unknown>(path: string): Promise<BackendResult<T>> {
  let cookieHeader = "";
  let store: Awaited<ReturnType<typeof cookies>> | undefined;
  try {
    store = await cookies();
    cookieHeader = await currentCookieHeader();
  } catch {
    // Outside a request scope (unit tests): treat as unauthenticated.
    return { ok: false, failure: "unauthenticated", status: 401 };
  }

  if (!cookieHeader) return { ok: false, failure: "unauthenticated", status: 401 };

  const send = (cookie: string) =>
    fetch(`${API_BASE}${path}`, {
      method: "GET",
      headers: { cookie, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  let res: Response;
  try {
    res = await send(cookieHeader);

    // The backend rotates wos_session constantly. A 401 usually means we sent a
    // cookie that a concurrent call already superseded, not that the user is
    // logged out — retry once with the rotated value before believing it.
    if (res.status === 401) {
      const rotated = parseRotatedSession(res);
      if (rotated) {
        res = await send(replaceSessionCookie(cookieHeader, rotated.value));
      }
    }
  } catch {
    return { ok: false, failure: "unavailable", status: 0 };
  }

  // Carry any rotation forward for the rest of this request.
  noteRotation(res, store);

  if (!res.ok) return { ok: false, failure: classify(res.status), status: res.status };

  const body = await res.json().catch(() => null);
  return { ok: true, data: (body?.data ?? body) as T };
}

// GET /projects/:projectId/me — the caller's effective permissions on this
// project. Cached per request so every server component in one render shares a
// single call.
export const fetchProjectAccess = cache(async function fetchProjectAccess(
  projectId: string
): Promise<BackendResult<ProjectAccess>> {
  const res = await backendFetch(
    `/api/v1/projects/${encodeURIComponent(projectId)}/me`
  );
  if (!res.ok) return res;
  return { ok: true, data: toProjectAccess(res.data) };
});

// GET /projects/:projectId — project detail for rendering the dashboard.
const fetchProjectDetail = cache(async function fetchProjectDetail(
  projectId: string
): Promise<BackendResult<Record<string, unknown>>> {
  return backendFetch<Record<string, unknown>>(
    `/api/v1/projects/${encodeURIComponent(projectId)}`
  );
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
