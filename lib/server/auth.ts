import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_PROJECT_ID } from "./project-context";
import {
  currentCookieHeader,
  noteRotation,
  parseRotatedSession,
  persistRotatedCookie,
  replaceSessionCookie,
  type RotatedCookie,
} from "./session-cookie";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  project_id: string;
  organizationId?: string;
  orgRoles?: string[];
  isPlatformAdmin?: boolean;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function toSessionUser(raw: any): SessionUser | null {
  if (!raw || typeof raw !== "object") return null;

  const user = raw.user ?? raw.data ?? raw;
  const id = user.id ?? user.userId ?? user.sub;
  const email = user.email ?? "";
  if (!id) return null;

  const name =
    user.name ||
    [user.firstName ?? user.first_name, user.lastName ?? user.last_name]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    email;

  const organizationId =
    user.organizationId ?? user.organization_id ?? user.org_id ?? user.organization?.id;
  const rawRoles = user.orgRoles ?? user.org_roles ?? user.roles;
  const orgRoles: string[] | undefined = Array.isArray(rawRoles)
    ? rawRoles.map(String)
    : typeof rawRoles === "string"
      ? [rawRoles]
      : undefined;
  const isPlatformAdmin =
    user.isPlatformAdmin ?? user.is_platform_admin ?? undefined;

  return {
    id,
    name,
    email,
    phone: user.phone ?? null,
    // /auth/me returns identity + permissions, not a project. Leave this empty
    // when absent rather than substituting a placeholder id — a fake id reads as
    // a real project and surfaces as "no access to this project". Callers that
    // need the current project use resolveProjectId() (GET /projects/mine).
    project_id: user.project_id ?? user.projectId ?? "",
    ...(organizationId ? { organizationId: String(organizationId) } : {}),
    ...(orgRoles ? { orgRoles } : {}),
    ...(typeof isPlatformAdmin === "boolean" ? { isPlatformAdmin } : {}),
  };
}

function fetchMe(cookieHeader: string): Promise<Response> {
  return fetch(`${API_BASE}/api/v1/auth/me`, {
    method: "GET",
    headers: { cookie: cookieHeader, accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(3_000),
  });
}



export const getAuthenticatedUser = cache(async function getAuthenticatedUser(): Promise<SessionUser | null> {
  try {
    if (process.env.PLAYWRIGHT_TEST === "true") {
      return {
        id: "usr-ranjan",
        name: "Ranjan Ojha",
        email: "ranjan@example.com",
        phone: "+91 98765 43210",
        project_id: DEFAULT_PROJECT_ID,
      };
    }

    const cookieStore = await cookies();
    const cookieHeader = await currentCookieHeader();
    if (!cookieHeader) return null;

    let res = await fetchMe(cookieHeader);

    // Stale-cookie recovery: if a 401 carried a rotated cookie, retry once with it, then persist it.
    let recovered: RotatedCookie | null = null;
    if (res.status === 401) {
      recovered = parseRotatedSession(res);
      if (recovered) {
        res = await fetchMe(replaceSessionCookie(cookieHeader, recovered.value));
      }
    }

    if (!res.ok) return null;

    // Record the rotation in the per-request box too, so later server-side
    // calls in this render (project access, dashboard reads) send the fresh
    // cookie instead of the snapshot this call already superseded.
    noteRotation(res, cookieStore);
    if (recovered) persistRotatedCookie(recovered, cookieStore);

    const body = await res.json().catch(() => null);
    return toSessionUser(body);
  } catch (error: any) {
    const msg = error instanceof Error ? error.message : String(error);

    // In Vitest, cookies() throws a request-scope error; treat as unauthenticated.
    if (msg.includes("outside a request scope") || msg.includes("AsyncLocalStorage")) {
      return null;
    }

    // Bubble up Next.js dynamic routing/prerendering signals so the build compiler catches them.
    if (msg.includes("prerender") || error.digest === "HANGING_PROMISE_REJECTION" || error.name === "DynamicServerError") {
      throw error;
    }

    if (error.name === "TimeoutError") {
      console.warn("Timeout fetching authenticated user (backend may be down or unreachable).");
      return null;
    }

    console.error("Error fetching authenticated user:", error);
    return null;
  }
});
