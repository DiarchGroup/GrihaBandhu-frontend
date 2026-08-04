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

// Reads a project-scoped endpoint. Resolves to FORBIDDEN on 403 so the caller
// can hide the section; redirects to login on a 401 that survives one session
// sync (the backend rotates wos_session, so the first 401 is often stale-cookie).
export async function fetchProjectResource<T>(
  projectId: string,
  resource: string
): Promise<T | Forbidden> {
  const url = `/api/projects/${encodeURIComponent(projectId)}/${resource}`;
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
    throw new Error(body?.error ?? `Failed to load ${resource} (${res.status})`);
  }

  return (await res.json()) as T;
}
