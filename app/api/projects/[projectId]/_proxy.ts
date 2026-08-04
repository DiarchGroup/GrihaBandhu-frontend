import { NextResponse } from "next/server";
import { hasPermission, type Permission } from "@/lib/permissions";
import { backendFetch, fetchProjectAccess } from "@/lib/server/project-access";

// Status codes the client layer keys off. 403 must stay 403 (hide the feature)
// and 401 must stay 401 (session expired) — handleApiError() collapses both to
// 400, which would break gating, so these routes don't use it.
function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

// Proxies one project-scoped read, enforcing `permission` server-side first.
// Checking /me here (rather than trusting the caller) keeps the permission
// boundary on the server: a client that calls the route directly still gets 403.
export async function proxyProjectRead(
  projectId: string,
  permission: Permission | null,
  backendPath: string
) {
  if (!projectId) return fail(404, "Unknown project");

  if (permission) {
    const access = await fetchProjectAccess(projectId);
    if (!access.ok) {
      if (access.failure === "unauthenticated") return fail(401, "Session expired");
      if (access.failure === "unavailable") return fail(503, "Permission service unavailable");
      return fail(403, "No access to this project");
    }
    if (!hasPermission(access.data, permission)) {
      return fail(403, `Missing permission: ${permission}`);
    }
  }

  const res = await backendFetch(backendPath);
  if (!res.ok) {
    const status = res.status || 503;
    const message =
      res.failure === "unauthenticated"
        ? "Session expired"
        : res.failure === "forbidden"
          ? "Forbidden"
          : res.failure === "not-found"
            ? "Not found"
            : "Upstream unavailable";
    return fail(status, message);
  }

  return NextResponse.json(res.data);
}
