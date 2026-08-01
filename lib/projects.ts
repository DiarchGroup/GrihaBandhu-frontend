import { loginUrl } from "./login";

export type Project = {
  id: string;
  name: string;
  organizationId: string;
  customerName?: string;
  clientEmail?: string;
  projectManagerUserId?: string;
  location?: string;
  progressPercent?: number;
  daysOnSite?: number;
  daysRemaining?: number;
  amountPaidInr?: number;
  totalBudgetInr?: number;
  lastUpdatedAt?: string;
  status?: string;
};

export type Organization = {
  id: string;
  label: string;
};

// Org id -> real name, populated whenever orgs are fetched. Lets orgLabel()
// return the human name anywhere, without threading it through every caller.
const orgNames = new Map<string, string>();

export function registerOrgNames(orgs: Organization[]): void {
  for (const o of orgs) if (o.id && o.label) orgNames.set(o.id, o.label);
}

// Prefer the registered name; fall back to a readable id, e.g.
// "org_01KWMVQ4H1WXDWM1VHKF938QM7" -> "Org 01KWMVQ4".
export function orgLabel(id: string): string {
  const known = orgNames.get(id);
  if (known) return known;
  const stripped = id.replace(/^org[_-]/i, "");
  return `Org ${stripped.slice(0, 8)}`;
}

function toOrganizations(raw: any): Organization[] {
  const list = Array.isArray(raw)
    ? raw
    : raw?.data ?? raw?.organizations ?? raw?.items ?? [];
  if (!Array.isArray(list)) return [];

  const orgs = list
    .map((o: any): Organization | null => {
      const id = o?.id ?? o?.organizationId ?? o?.organization_id ?? o?.orgId ?? o?.org_id;
      if (!id) return null;
      const name =
        o?.organization_name ?? o?.organizationName ?? o?.name ?? o?.title;
      // Register the real name first so orgLabel() below (and elsewhere) uses it.
      if (name) orgNames.set(String(id), String(name));
      return { id: String(id), label: String(name ?? orgLabel(String(id))) };
    })
    .filter((o): o is Organization => o !== null);
  return orgs;
}

function toProjects(raw: any): Project[] {
  const list = Array.isArray(raw)
    ? raw
    : raw?.data ?? raw?.projects ?? raw?.items ?? [];
  if (!Array.isArray(list)) return [];

  const pick = (p: any, ...keys: string[]) => {
    for (const k of keys) if (p?.[k] !== undefined && p[k] !== null) return p[k];
    return undefined;
  };
  const num = (v: unknown) => (v === undefined || v === null || v === "" || isNaN(Number(v)) ? undefined : Number(v));
  const str = (v: unknown) => (v === undefined || v === null || v === "" ? undefined : String(v));

  return list
    .map((p: any): Project | null => {
      const id = p?.id ?? p?.projectId ?? p?.project_id;
      if (!id) return null;
      const name =
        p?.project_name ?? p?.projectName ?? p?.name ?? p?.title ?? String(id);
      const organizationId = String(
        p?.organization_id ?? p?.organizationId ?? p?.orgId ?? p?.org_id ?? ""
      );
      return {
        id: String(id),
        name: String(name),
        organizationId,
        customerName: str(pick(p, "customer_name", "customerName", "customer")),
        clientEmail: str(pick(p, "client_email", "clientEmail", "email")),
        projectManagerUserId: str(pick(p, "project_manager_user_id", "projectManagerUserId", "pm_user_id")),
        location: str(pick(p, "location", "site_location", "city")),
        progressPercent: num(pick(p, "progress_percent", "progressPercent", "progress")),
        daysOnSite: num(pick(p, "days_on_site", "daysOnSite")),
        daysRemaining: num(pick(p, "days_remaining", "daysRemaining", "days_left", "daysLeft")),
        amountPaidInr: num(pick(p, "amount_paid_inr", "amountPaidInr", "amount_paid")),
        totalBudgetInr: num(pick(p, "total_budget_inr", "totalBudgetInr", "total_budget", "budget")),
        lastUpdatedAt: str(pick(p, "last_updated_at", "lastUpdatedAt", "updated_at")),
        status: str(pick(p, "status", "project_status")),
      };
    })
    .filter((p): p is Project => p !== null);
}

export function deriveOrganizations(projects: Project[]): Organization[] {
  const seen = new Map<string, Organization>();
  for (const p of projects) {
    if (p.organizationId && !seen.has(p.organizationId)) {
      seen.set(p.organizationId, { id: p.organizationId, label: orgLabel(p.organizationId) });
    }
  }
  return [...seen.values()];
}

let projectsCache: { data: Project[]; timestamp: number } | null = null;
let projectsFetchPromise: Promise<Project[]> | null = null;

let orgsCache: { data: Organization[]; timestamp: number } | null = null;
let orgsFetchPromise: Promise<Organization[]> | null = null;

let myOrgCache: { data: Organization | null; timestamp: number } | null = null;
let myOrgFetchPromise: Promise<Organization | null> | null = null;

const CACHE_TTL_MS = 30_000;

export function invalidateProjectCache(): void {
  projectsCache = null;
  projectsFetchPromise = null;
  orgsCache = null;
  orgsFetchPromise = null;
  myOrgCache = null;
  myOrgFetchPromise = null;
}

export async function fetchProjects(): Promise<Project[]> {
  if (projectsCache && Date.now() - projectsCache.timestamp < CACHE_TTL_MS) {
    return projectsCache.data;
  }
  if (projectsFetchPromise) {
    return projectsFetchPromise;
  }
  projectsFetchPromise = (async () => {
    try {
      const res = await fetchWithSessionRetry("/api/v1/projects", {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) return [];
      const body = await res.json().catch(() => null);
      const data = toProjects(body);
      projectsCache = { data, timestamp: Date.now() };
      return data;
    } catch {
      return [];
    } finally {
      projectsFetchPromise = null;
    }
  })();
  return projectsFetchPromise;
}

// camelCase to match the backend PATCH DTO whitelist (it rejects snake_case).
export type UpdateProjectPayload = {
  customerName?: string;
  clientEmail?: string;
  projectManagerUserId?: string;
  projectName?: string;
  location?: string;
  organizationId?: string;
  totalBudgetInr?: number;
  progressPercent?: number;
  daysOnSite?: number;
  daysRemaining?: number;
  amountPaidInr?: number;
  alertText?: string;
  status?: string;
};

// camelCase to match the backend create DTO whitelist (same rules as PATCH).
export type NewProjectPayload = {
  customerName: string;
  clientEmail: string;
  projectManagerUserId: string;
  projectName: string;
  location: string;
  totalBudgetInr: number;
  // Optional per CreateProjectDto — omitted when the field is left blank.
  progressPercent?: number;
  daysOnSite?: number;
  daysRemaining?: number;
  amountPaidInr?: number;
  alertText?: string;
};

// On a 401, sync the rotated cookie once and retry before surfacing the failure.
async function fetchWithSessionRetry(
  input: RequestInfo,
  init: RequestInit
): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status !== 401) return res;
  const ok = await refreshSession();
  if (!ok) return res;
  return fetch(input, init);
}

export async function createProject(payload: NewProjectPayload): Promise<Project> {
  invalidateProjectCache();
  const res = await fetchWithSessionRetry("/api/v1/projects", {
    method: "POST",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await mutationError(res, "Create failed");
  }
  const body = await res.json().catch(() => null);
  const [project] = toProjects(body?.data ? body : { data: [body?.data ?? body] });
  return project ?? { id: "", name: payload.projectName, organizationId: "" };
}

export async function updateProject(
  projectId: string,
  payload: UpdateProjectPayload
): Promise<Project> {
  invalidateProjectCache();
  const res = await fetchWithSessionRetry(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await mutationError(res, "Update failed");
  }
  const body = await res.json().catch(() => null);
  const [project] = toProjects(body?.data ? body : { data: [body?.data ?? body] });
  return project ?? { id: projectId, name: "", organizationId: "" };
}

export async function deleteProject(projectId: string): Promise<void> {
  invalidateProjectCache();
  const res = await fetchWithSessionRetry(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    method: "DELETE",
    credentials: "include",
    headers: { accept: "application/json" },
  });
  if (!res.ok) {
    throw await mutationError(res, "Delete failed");
  }
}

async function refreshSession(): Promise<boolean> {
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

// On an auth failure, bounce to the login flow instead of surfacing a raw "invalid_jwt".
async function mutationError(res: Response, fallbackVerb: string): Promise<Error> {
  const body = await res.json().catch(() => null);
  const message =
    body?.message ?? body?.error ?? body?.detail ?? `${fallbackVerb} (${res.status})`;

  if (res.status === 401 || /invalid[_ ]?jwt|unauthor/i.test(String(message))) {
    if (typeof window !== "undefined") {
      window.location.href = loginUrl();
    }
    return new Error("Your session expired. Redirecting you to sign in again…");
  }

  return new Error(String(message));
}

export async function fetchOrganizations(): Promise<Organization[]> {
  if (orgsCache && Date.now() - orgsCache.timestamp < CACHE_TTL_MS) {
    return orgsCache.data;
  }
  if (orgsFetchPromise) {
    return orgsFetchPromise;
  }
  orgsFetchPromise = (async () => {
    try {
      const res = await fetchWithSessionRetry("/api/v1/organizations", {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (res.ok) {
        const body = await res.json().catch(() => null);
        const orgs = toOrganizations(body);
        if (orgs.length > 0) {
          orgsCache = { data: orgs, timestamp: Date.now() };
          return orgs;
        }
      }
    } catch {
      /* fall through to /api/v1/organizations/me */
    }

    // Non-superadmins (org admins) do not have access to GET /api/v1/organizations.
    // Fall back to fetching their own organization from /api/v1/organizations/me.
    const myOrg = await fetchMyOrganization();
    const result = myOrg ? [myOrg] : [];
    orgsCache = { data: result, timestamp: Date.now() };
    return result;
  })();
  return orgsFetchPromise;
}

// The caller's own organization, from GET /api/v1/organizations/me. Used by the
// org-admin views to resolve their org name without listing every org.
export async function fetchMyOrganization(): Promise<Organization | null> {
  if (myOrgCache && Date.now() - myOrgCache.timestamp < CACHE_TTL_MS) {
    return myOrgCache.data;
  }
  if (myOrgFetchPromise) {
    return myOrgFetchPromise;
  }
  myOrgFetchPromise = (async () => {
    try {
      const res = await fetchWithSessionRetry("/api/v1/organizations/me", {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) return null;
      const body = await res.json().catch(() => null);
      const data = body?.data ?? body;
      const [org] = toOrganizations([data]);
      const result = org ?? null;
      myOrgCache = { data: result, timestamp: Date.now() };
      return result;
    } catch {
      return null;
    } finally {
      myOrgFetchPromise = null;
    }
  })();
  return myOrgFetchPromise;
}


export type ProjectRole = { id: string; name: string };
export type ProjectAccess = {
  roles: ProjectRole[];
  permissions: string[];
};

export async function fetchMyProjectAccess(projectId: string): Promise<ProjectAccess | null> {
  try {
    const res = await fetchWithSessionRetry(
      `/api/v1/projects/${encodeURIComponent(projectId)}/me`,
      {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    const data = body?.data ?? body;
    if (!data) return null;
    const roles: ProjectRole[] = Array.isArray(data.roles)
      ? data.roles
          .map((r: any) => ({ id: String(r?.id ?? ""), name: String(r?.name ?? "") }))
          .filter((r: ProjectRole) => r.id || r.name)
      : [];
    const permissions: string[] = Array.isArray(data.permissions)
      ? data.permissions.map(String)
      : [];
    return { roles, permissions };
  } catch {
    return null;
  }
}

// Convenience: does the caller hold a given permission on this project?
export async function hasProjectPermission(projectId: string, permission: string): Promise<boolean> {
  const access = await fetchMyProjectAccess(projectId);
  return access?.permissions.includes(permission) ?? false;
}

export async function fetchProjectsForOrg(organizationId: string): Promise<Project[]> {
  try {
    const res = await fetchWithSessionRetry(
      `/api/v1/organizations/${encodeURIComponent(organizationId)}/projects`,
      {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const body = await res.json().catch(() => null);
    return toProjects(body);
  } catch {
    return [];
  }
}

// Tries GET /api/v1/projects/{id}, then falls back to the org-scoped project
// list (GET /projects) — which any org member can read. Avoids the platform-
// admin-only per-org endpoints so org-admins can open a project detail.
export async function fetchProject(projectId: string): Promise<Project | null> {
  try {
    const res = await fetchWithSessionRetry(
      `/api/v1/projects/${encodeURIComponent(projectId)}`,
      {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      }
    );
    if (res.ok) {
      const body = await res.json().catch(() => null);
      const [project] = toProjects(body?.data ? body : { data: [body?.data ?? body] });
      if (project?.id) return project;
    }
  } catch {
    /* fall through to the list scan */
  }

  try {
    const all = await fetchProjects();
    return all.find((p) => p.id === projectId) ?? null;
  } catch {
    return null;
  }
}
