import { NextResponse } from "next/server";
import { PERMISSIONS, hasPermission } from "@/lib/permissions";
import { backendFetch, fetchProjectAccess } from "@/lib/server/project-access";

type Params = { params: Promise<{ projectId: string }> };

// Same status contract as _proxy.ts: 401/403 must survive intact for the client
// gating to work, so handleApiError() (which collapses both to 400) isn't used.
function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

// GET /projects/:projectId/members returns only userId/roleId — no display
// identity. GET /users holds the real name and email, so the join happens here
// rather than in each client: one upstream pair, and the directory read stays
// server-side where the caller's cookies are already available.
export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  if (!projectId) return fail(404, "Unknown project");

  const access = await fetchProjectAccess(projectId);
  if (!access.ok) {
    if (access.failure === "unauthenticated") return fail(401, "Session expired");
    if (access.failure === "unavailable") return fail(503, "Permission service unavailable");
    return fail(403, "No access to this project");
  }
  if (!hasPermission(access.data, PERMISSIONS.projectView)) {
    return fail(403, `Missing permission: ${PERMISSIONS.projectView}`);
  }

  const [members, users] = await Promise.all([
    backendFetch(`/api/v1/projects/${encodeURIComponent(projectId)}/members`),
    // Listing users is admin-only. A refusal here isn't fatal — the members
    // list still renders, just without enriched names.
    backendFetch("/api/v1/users"),
  ]);

  if (!members.ok) {
    const status = members.status || 503;
    const message =
      members.failure === "unauthenticated"
        ? "Session expired"
        : members.failure === "forbidden"
          ? "Forbidden"
          : members.failure === "not-found"
            ? "Not found"
            : "Upstream unavailable";
    return fail(status, message);
  }

  return NextResponse.json(
    users.ok ? enrich(members.data, users.data) : members.data
  );
}

function str(v: unknown): string | undefined {
  if (typeof v === "string" && v.trim() !== "") return v.trim();
  if (typeof v === "number") return String(v);
  return undefined;
}

function pick(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    const s = str(v);
    if (s) return s;
  }
  return undefined;
}

function listOf(raw: any): any[] {
  const root = raw?.data ?? raw ?? {};
  if (Array.isArray(root)) return root;
  const list = root.members ?? root.users ?? root.items ?? [];
  return Array.isArray(list) ? list : [];
}

// Adds name/email/phone to each member from the matching user record. Fields the
// members payload already carries win; the shape is otherwise passed through
// untouched so existing readers keep working.
function enrich(rawMembers: unknown, rawUsers: unknown) {
  const members = listOf(rawMembers);
  const users = listOf(rawUsers);
  if (members.length === 0 || users.length === 0) return rawMembers;

  const byId = new Map<string, any>();
  for (const u of users) {
    const id = pick(u?.id, u?.userId, u?.user_id);
    if (id) byId.set(id, u);
  }

  return members.map((m: any) => {
    const id = pick(m?.userId, m?.user_id, m?.id);
    const u = id ? byId.get(id) : undefined;
    if (!u) return m;
    return {
      ...m,
      name: pick(m?.name, u?.name, u?.fullName, u?.full_name,
        [pick(u?.firstName, u?.first_name), pick(u?.lastName, u?.last_name)].filter(Boolean).join(" ")),
      email: pick(m?.email, u?.email, u?.emailAddress, u?.email_address),
      phone: pick(m?.phone, m?.phoneNumber, u?.phone, u?.phoneNumber, u?.phone_number),
    };
  });
}
