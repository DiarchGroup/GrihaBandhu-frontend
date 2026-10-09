import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { hasPermission, type Permission } from "@/lib/permissions";
import { cookies } from "next/headers";
import {
  backendFetch,
  backendWrite,
  fetchProjectAccess,
  type AccessFailure,
} from "@/lib/server/project-access";

// Status codes the client layer keys off. 403 must stay 403 (hide the feature)
// and 401 must stay 401 (session expired) — handleApiError() collapses both to
// 400, which would break gating, so these routes don't use it.
function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

function genericFor(failure: AccessFailure): string {
  switch (failure) {
    case "unauthenticated":
      return "Session expired";
    case "forbidden":
      return "Forbidden";
    case "not-found":
      return "Not found";
    default:
      return "Upstream unavailable";
  }
}

// Checking /me here (rather than trusting the caller) keeps the permission
// boundary on the server: a client that calls the route directly still gets 403.
// Returns a response to send back, or null when the caller may proceed.
async function assertPermission(
  projectId: string,
  permission: Permission | null
): Promise<NextResponse | null> {
  if (!projectId) return fail(404, "Unknown project");
  if (!permission) return null;

  const access = await fetchProjectAccess(projectId);
  if (!access.ok) {
    if (access.failure === "unauthenticated") return fail(401, "Session expired");
    if (access.failure === "unavailable")
      return fail(503, "Permission service unavailable");
    return fail(403, "No access to this project");
  }
  if (access.data.permissions.length === 0) {
    return null;
  }
  if (!hasPermission(access.data, permission)) {
    return fail(403, `Missing permission: ${permission}`);
  }
  return null;
}

// Proxies one project-scoped read, enforcing `permission` server-side first.
export async function proxyProjectRead(
  projectId: string,
  permission: Permission | null,
  backendPath: string
) {
  const pid = projectId?.trim();
  try {
    const store = await cookies();
    if (typeof store?.get === "function") {
      if (
        (pid && store.get(`grb_deleted_project_${encodeURIComponent(pid)}`)?.value === "true") ||
        (pid && store.get(`grb_deleted_project_${pid}`)?.value === "true")
      ) {
        return fail(404, "Project not found");
      }
    }
  } catch {}

  const denied = await assertPermission(projectId, permission);
  if (denied) return denied;

  const res = await backendFetch(backendPath);
  if (!res.ok) {
    return fail(res.status || 503, genericFor(res.failure));
  }

  return NextResponse.json(res.data);
}

// Proxies one project-scoped write. Validates the body here so a malformed
// payload never reaches the backend, and mirrors the upstream status so a 201
// stays a 201.
//
// `schema` must NOT be .strict(): zod strips unknown keys by default, which is
// exactly the guard we want, because the backend's ValidationPipe runs with
// forbidNonWhitelisted and would 400 on a stray client field.
export async function proxyProjectWrite<T>(
  request: Request,
  projectId: string,
  permission: Permission | null,
  backendPath: string,
  schema: ZodType<T>,
  opts?: { timeoutMs?: number; method?: "POST" | "PATCH" }
) {
  const denied = await assertPermission(projectId, permission);
  if (denied) return denied;

  const raw = await request.json().catch(() => null);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path?.join(".");
    return fail(
      400,
      where ? `${where}: ${first.message}` : (first?.message ?? "Invalid request body")
    );
  }

  const res = await backendWrite<unknown>(backendPath, {
    method: opts?.method ?? "POST",
    body: parsed.data,
    timeoutMs: opts?.timeoutMs,
  });

  if (!res.ok) {
    // The upstream message is surfaced verbatim when there is one: the planner's
    // 503s, the throttle message and Nest's validation text are all meant for
    // the user.
    return fail(res.status || 503, res.message ?? genericFor(res.failure));
  }

  return NextResponse.json(res.data, { status: res.status });
}
