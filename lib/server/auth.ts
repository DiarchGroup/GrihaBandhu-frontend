import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_PROJECT_ID } from "./project-context";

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

const SESSION_COOKIE = "wos_session";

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
    project_id: user.project_id ?? user.projectId ?? DEFAULT_PROJECT_ID,
    ...(organizationId ? { organizationId: String(organizationId) } : {}),
    ...(orgRoles ? { orgRoles } : {}),
    ...(typeof isPlatformAdmin === "boolean" ? { isPlatformAdmin } : {}),
  };
}

type RotatedCookie = { value: string; maxAge?: number; expires?: Date };
function parseRotatedSession(res: Response): RotatedCookie | null {
  // getSetCookie() returns each Set-Cookie separately; a plain .get() folds them into one comma-joined string and corrupts values.
  const raw: string[] =
    typeof (res.headers as any).getSetCookie === "function"
      ? (res.headers as any).getSetCookie()
      : (res.headers.get("set-cookie") ? [res.headers.get("set-cookie")!] : []);

  const line = raw.find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!line) return null;

  const parts = line.split(";").map((p) => p.trim());
  const value = parts[0].slice(SESSION_COOKIE.length + 1);
  // An empty value means the backend is clearing the session (logout), not rotating.
  if (!value) return null;

  const out: RotatedCookie = { value };
  for (const p of parts.slice(1)) {
    const [k, v] = p.split("=");
    const key = k.toLowerCase();
    if (key === "max-age" && v) out.maxAge = Number(v);
    else if (key === "expires" && v) out.expires = new Date(v);
  }
  return out;
}

function persistRotatedSession(res: Response, store: Awaited<ReturnType<typeof cookies>>): void {
  const rotated = parseRotatedSession(res);
  if (rotated) persistRotatedCookie(rotated, store);
}

function persistRotatedCookie(rotated: RotatedCookie, store: Awaited<ReturnType<typeof cookies>>): void {
  try {
    store.set({
      name: SESSION_COOKIE,
      value: rotated.value,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      ...(rotated.maxAge !== undefined ? { maxAge: rotated.maxAge } : {}),
      ...(rotated.expires !== undefined ? { expires: rotated.expires } : {}),
    });
  } catch {
    // Read-only (SSR render); /api/session/sync covers this path.
  }
}

function fetchMe(cookieHeader: string): Promise<Response> {
  return fetch(`${API_BASE}/api/v1/auth/me`, {
    method: "GET",
    headers: { cookie: cookieHeader, accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(3_000),
  });
}

function replaceSessionCookie(cookieHeader: string, value: string): string {
  const parts = cookieHeader.split("; ").filter(Boolean);
  const idx = parts.findIndex((p) => p.startsWith(`${SESSION_COOKIE}=`));
  const next = `${SESSION_COOKIE}=${value}`;
  if (idx === -1) parts.push(next);
  else parts[idx] = next;
  return parts.join("; ");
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
    const cookieHeader = cookieStore.toString();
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

    persistRotatedSession(res, cookieStore);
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

    console.error("Error fetching authenticated user:", error);
    return null;
  }
});
