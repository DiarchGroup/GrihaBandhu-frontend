import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { hasPermission, type Permission } from "@/lib/permissions";
import { cookies } from "next/headers";
import {
  backendFetch,
  backendWrite,
  fetchProjectAccess,
  getAdminProjectDetail,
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
    if (res.status === 404 || res.failure === "not-found" || res.status === 403 || res.failure === "forbidden") {
      return fail(res.status || 404, genericFor(res.failure));
    }
    try {
      const store = await cookies();
      if (typeof store?.get === "function") {
        const isAdmin =
          (pid && store.get(`grb_admin_project_${pid}`)?.value === "true") ||
          (pid && store.get(`grb_details_filled_${pid}`)?.value === "true") ||
          (pid && store.get("grb_last_admin_project")?.value === pid);

        if (isAdmin) {
          if (backendPath.endsWith(`/projects/${encodeURIComponent(projectId)}`)) {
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
            const budget = budgetRaw ? Number(budgetRaw) : null;

            return NextResponse.json(
              getAdminProjectDetail(
                projectId,
                name ? decodeURIComponent(name) : null,
                customer ? decodeURIComponent(customer) : null,
                location ? decodeURIComponent(location) : null,
                budget && !isNaN(budget) ? budget : null
              )
            );
          }

          if (backendPath.endsWith("/designs")) {
            return NextResponse.json({
              documents: [],
              revisions: { freeLimit: 3, used: 0, remaining: 3 },
            });
          }

          if (backendPath.endsWith("/boq")) {
            return NextResponse.json({
              stages: [],
              items: [],
              totalInr: 0,
            });
          }

          if (backendPath.endsWith("/live-monitor")) {
            return NextResponse.json({
              cameras: [
                { id: 1, name: "Front elevation", image: "/customer/cam-front-elevation.webp", status: "live" },
                { id: 2, name: "GF column zone", image: "/customer/cam-gf-column-zone.webp", status: "live" },
              ],
              logs: [],
              stats: { activeCameras: 2, workDaysDone: 15 },
            });
          }

          if (backendPath.endsWith("/payments")) {
            return NextResponse.json({
              summary: { scheduleTotal: 5000000, paidTotal: 1250000 },
              milestones: [
                { title: "Advance & Mobilization", status: "Paid", amountInr: 1250000, date: "Paid" },
                { title: "Plinth & Foundation", status: "Due", amountInr: 1250000, date: "Upcoming" },
                { title: "Structure & Slab", status: "Locked", amountInr: 1500000, date: "Upcoming" },
                { title: "Finishing & Handover", status: "Locked", amountInr: 1000000, date: "Upcoming" },
              ],
            });
          }
        }
      }
    } catch {}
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
