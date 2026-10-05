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
  skipLandingPage?: boolean;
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
  const skipLandingPage =
    user.skipLandingPage ??
    user.skip_landing_page ??
    user.preferences?.skipLandingPage ??
    user.preferences?.skip_landing_page;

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
    skipLandingPage: typeof skipLandingPage === "boolean" ? skipLandingPage : false,
  };
}

// Transient network faults (DNS blips, dropped sockets, a cold connection that
// overran the budget) are not "logged out" — but every throw here lands in the
// catch below, which returns null and reads as an expired session. Retry those
// once; HTTP responses (401 included) are answers and pass straight through.
function isTransientNetworkError(error: unknown): boolean {
  const err = error as { name?: string; cause?: { code?: string }; code?: string };
  if (err?.name === "TimeoutError" || err?.name === "AbortError") return true;
  const code = err?.cause?.code ?? err?.code;
  return (
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN" ||
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    code === "UND_ERR_SOCKET"
  );
}

function requestMe(cookieHeader: string): Promise<Response> {
  return fetch(`${API_BASE}/api/v1/auth/me`, {
    method: "GET",
    headers: { cookie: cookieHeader, accept: "application/json" },
    cache: "no-store",
    // Matches the /api/session/sync budget. 3s was tight enough that a cold
    // connection (fresh DNS + TLS) could trip it while the backend was healthy.
    signal: AbortSignal.timeout(8_000),
  });
}

async function fetchMe(cookieHeader: string): Promise<Response> {
  try {
    return await requestMe(cookieHeader);
  } catch (error) {
    if (!isTransientNetworkError(error)) throw error;
    return requestMe(cookieHeader);
  }
}



export const getAuthenticatedUser = cache(async function getAuthenticatedUser(): Promise<SessionUser | null> {
  try {
    // Playwright's webServer runs `npm run dev` (playwright.config.ts), so this
    // only ever needs to work outside a production build. The NODE_ENV check is
    // the actual security control: without it, setting one env var on a deployed
    // instance hands every visitor an authenticated session — and with
    // PLAYWRIGHT_TEST_ADMIN, a platform-admin one.
    if (
      process.env.PLAYWRIGHT_TEST === "true" &&
      process.env.NODE_ENV !== "production"
    ) {
      return {
        id: "usr-ranjan",
        name: "Ranjan Ojha",
        email: "ranjan@example.com",
        phone: "+91 98765 43210",
        project_id: DEFAULT_PROJECT_ID,
        // Opt-in: the default mock is a portal member, so the admin section
        // redirects it away. Set this to exercise /admin-* under PLAYWRIGHT_TEST.
        ...(process.env.PLAYWRIGHT_TEST_ADMIN === "true"
          ? { isPlatformAdmin: true }
          : {}),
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
    const sessionUser = toSessionUser(body);
    if (sessionUser) {
      const prefCookie = cookieStore.get("pref_skip_landing")?.value;
      const seenCookie = sessionUser.id
        ? cookieStore.get(`gb_welcome_seen_${sessionUser.id}`)?.value
        : undefined;
      if (prefCookie === "true" || seenCookie === "1") {
        sessionUser.skipLandingPage = true;
      } else if (prefCookie === "false") {
        sessionUser.skipLandingPage = false;
      }
    }
    return sessionUser;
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

    if (error.name === "TimeoutError" || isTransientNetworkError(error)) {
      console.warn("Backend auth service is unreachable or DNS lookup failed.");
      return null;
    }

    console.error("Error fetching authenticated user:", error);
    return null;
  }
});
