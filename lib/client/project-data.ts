import { loginUrl } from "@/lib/login";

// Sentinel for "the backend refused this feature for this user". Callers render
// nothing instead of an error — a 403 is an expected outcome of gating, not a
// failure. Distinct from null/undefined so "hidden" and "empty" stay separable.
export const FORBIDDEN = Symbol("forbidden");
export type Forbidden = typeof FORBIDDEN;

export function isForbidden<T>(value: T | Forbidden): value is Forbidden {
  return value === FORBIDDEN;
}

async function syncSession(): Promise<boolean> {
  try {
    const res = await fetch("/api/session/sync", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return false;
    const body = await res.json().catch(() => null);
    return body?.authenticated === true;
  } catch {
    return false;
  }
}

function redirectToLogin(): never {
  if (typeof window !== "undefined") window.location.href = loginUrl();
  // Surfaced only if the redirect hasn't taken effect yet.
  throw new Error("Your session expired. Redirecting you to sign in again…");
}

// Reads that must keep going through the BFF because the route does real
// server-side work. `members` joins /projects/:id/members with /users — the
// directory read is admin-only, so the browser can't do that join itself.
// ai-planner reads sit beside its writes, which stay proxied for validation.
function isProxiedRead(resource: string): boolean {
  return (
    resource === "members" ||
    // Milestone reads retain the permission-checking BFF route.
    resource === "milestones" ||
    resource.startsWith("ai-planner")
  );
}

// Passthrough reads call the backend directly (rewritten by next.config.ts) —
// the same convention the orgadmin/platformadmin screens use, so they show up as
// /api/v1/... in the network tab.
function readUrl(projectId: string, resource: string): string {
  const id = encodeURIComponent(projectId);
  if (isProxiedRead(resource)) return `/api/projects/${id}/${resource}`;
  // resource === "" means the project detail itself — no trailing slash.
  return resource
    ? `/api/v1/projects/${id}/${resource}`
    : `/api/v1/projects/${id}`;
}

// Reads a project-scoped endpoint. Resolves to FORBIDDEN on 403 so the caller
// can hide the section; redirects to login on a 401 that survives one session
// sync (the backend rotates wos_session, so the first 401 is often stale-cookie).
export async function fetchProjectResource<T>(
  projectId: string,
  resource: string,
): Promise<T | Forbidden> {
  const url = readUrl(projectId, resource);
  const init: RequestInit = {
    method: "GET",
    credentials: "include",
    headers: { accept: "application/json" },
    cache: "no-store",
  };

  let res = await fetch(url, init);

  if (res.status === 401) {
    const recovered = await syncSession();
    if (!recovered) redirectToLogin();
    res = await fetch(url, init);
    if (res.status === 401) redirectToLogin();
  }

  if (res.status === 403) return FORBIDDEN;

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    // The BFF reports {error}; the backend reports {message}. Both paths are
    // live now, so accept either.
    throw new Error(
      body?.error ??
        body?.message ??
        `Failed to load ${resource} (${res.status})`,
    );
  }

  return (await res.json()) as T;
}

// Writes to a project-scoped endpoint. Same 401-then-sync-then-retry rule as
// the read path. Unlike reads, a 403 is thrown with the BFF error text — a
// failed action must explain itself, not collapse into a hide-the-widget signal.
//
// Retrying the POST is safe: a 401 is thrown by the backend's auth guard before
// any handler runs, so the first attempt cannot have had a side effect.
export async function writeProjectResource<T>(
  projectId: string,
  resource: string,
  body: unknown,
  options?: { signal?: AbortSignal; method?: "POST" | "PATCH" },
): Promise<T> {
  // Writes always go through the BFF: every write route validates the body with
  // zod before forwarding, and the planner routes also set their own
  // maxDuration/timeout ceilings. Bypassing that would lose both.
  const url = `/api/projects/${encodeURIComponent(projectId)}/${resource}`;
  const init: RequestInit = {
    method: options?.method ?? "POST",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
    cache: "no-store",
    ...(options?.signal ? { signal: options.signal } : {}),
  };

  let res = await fetch(url, init);

  if (res.status === 401) {
    const recovered = await syncSession();
    if (!recovered) redirectToLogin();
    res = await fetch(url, init);
    if (res.status === 401) redirectToLogin();
  }

  // Writes surface the 403 body. Unlike reads (where FORBIDDEN means "hide the
  // section"), a failed generate/chat must explain why — e.g. missing
  // permission or lost project access — rather than always saying the same
  // generic line. 401 above already covers "session died".
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const error = new Error(
      body?.error ?? body?.message ?? `Request failed (${res.status})`,
    );
    // 504 means the hop timed out, not that the write failed — either our BFF's
    // own upstream timeout or a reverse proxy cutting the request off. Callers
    // whose work is persisted server-side (planner generate) already treat a
    // TimeoutError as "may have succeeded", so reuse that name.
    if (res.status === 504) error.name = "TimeoutError";
    throw error;
  }

  return (await res.json()) as T;
}
