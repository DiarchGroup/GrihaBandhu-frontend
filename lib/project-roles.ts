export type ProjectRole = { id: string; label: string };

// The roles POST/PATCH /projects/:projectId/members accepts. GET /roles is the
// source of truth; this list is the offline fallback used until that resolves
// (and if the caller can't read it), so a picker is never empty.
export const PROJECT_ROLES: readonly ProjectRole[] = [
  { id: "role_organization_admin", label: "Organization Admin" },
  { id: "role_project_manager", label: "Project Manager" },
  { id: "role_site_supervisor", label: "Site Supervisor" },
  { id: "role_architect_designer", label: "Architect/Designer" },
  { id: "role_engineer_consultant", label: "Engineer/Consultant" },
  { id: "role_finance_user", label: "Finance User" },
  { id: "role_readonly_auditor", label: "Read-only Auditor" },
];

// The role that makes a project "managed" — the Teams page keys off it.
export const PROJECT_MANAGER_ROLE_ID = "role_project_manager";

// id -> label, seeded from the fallback and extended by whatever GET /roles
// returns, so roleLabel()/isAssignableRole() pick up server-side roles too.
const LABELS = new Map<string, string>(PROJECT_ROLES.map((r) => [r.id, r.label]));

// Display name for a role id. Unknown ids (a role the fetch hasn't supplied yet)
// degrade to a readable form rather than showing nothing:
// "role_cost_estimator" -> "Cost Estimator".
export function roleLabel(roleId?: string | null): string {
  if (!roleId) return "—";
  const known = LABELS.get(roleId);
  if (known) return known;
  return roleId
    .replace(/^role[_-]/, "")
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// Whether a member's role can be reassigned. Only the assignable roles can be
// PATCHed, so an assignment outside them (the project's client/homeowner, whose
// role comes with the project rather than being granted) has nothing valid to
// change to — offering an edit would only produce a rejected request.
export function isAssignableRole(roleId?: string | null): boolean {
  return !!roleId && LABELS.has(roleId);
}

function toProjectRoles(raw: any): ProjectRole[] {
  const list = Array.isArray(raw) ? raw : raw?.data ?? raw?.roles ?? raw?.items ?? [];
  if (!Array.isArray(list)) return [];

  const str = (v: unknown) => {
    if (typeof v === "string" && v.trim() !== "") return v.trim();
    if (typeof v === "number") return String(v);
    return undefined;
  };

  return list
    .map((r: any): ProjectRole | null => {
      // A bare string array ("role_project_manager") is a plausible shape too.
      if (typeof r === "string") {
        const id = str(r);
        return id ? { id, label: roleLabel(id) } : null;
      }
      const id = str(r?.id) ?? str(r?.roleId) ?? str(r?.role_id) ?? str(r?.value) ?? str(r?.key);
      if (!id) return null;
      const label =
        str(r?.label) ?? str(r?.name) ?? str(r?.displayName) ?? str(r?.display_name) ??
        str(r?.title) ?? roleLabel(id);
      return { id, label };
    })
    .filter((r): r is ProjectRole => r !== null);
}

let rolesCache: { data: ProjectRole[]; timestamp: number } | null = null;
let rolesFetchPromise: Promise<ProjectRole[]> | null = null;
const CACHE_TTL_MS = 5 * 60_000;

export function invalidateRolesCache(): void {
  rolesCache = null;
  rolesFetchPromise = null;
}

// GET /roles — roles assignable to a project member. Falls back to the static
// list on any failure (including a 403) so the pickers keep working; the labels
// are registered so roleLabel() resolves fetched ids everywhere.
export async function fetchProjectRoles(): Promise<ProjectRole[]> {
  if (rolesCache && Date.now() - rolesCache.timestamp < CACHE_TTL_MS) {
    return rolesCache.data;
  }
  if (rolesFetchPromise) return rolesFetchPromise;

  rolesFetchPromise = (async () => {
    try {
      const res = await fetch("/api/v1/roles", {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) return [...PROJECT_ROLES];
      const body = await res.json().catch(() => null);
      const roles = toProjectRoles(body);
      // An empty/unrecognised payload shouldn't empty the dropdown.
      if (roles.length === 0) return [...PROJECT_ROLES];

      for (const r of roles) LABELS.set(r.id, r.label);
      rolesCache = { data: roles, timestamp: Date.now() };
      return roles;
    } catch {
      return [...PROJECT_ROLES];
    } finally {
      rolesFetchPromise = null;
    }
  })();
  return rolesFetchPromise;
}
