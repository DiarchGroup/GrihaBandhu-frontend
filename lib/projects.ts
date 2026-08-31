import { loginUrl } from "./login";
import { PROJECT_MANAGER_ROLE_ID } from "./project-roles";
import type { ProjectStatus } from "./project-status";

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
  // Optional schedule. Sent together or not at all; when both are set the
  // backend derives daysOnSite/daysRemaining and ignores manual values.
  startDate?: string;
  endDate?: string;
  // Sent by the API (alert_text) and editable via PATCH, so it has to be read
  // back — otherwise the edit form can't prefill it and a save would clear it.
  alertText?: string;
  status?: string;
};

export type Organization = {
  id: string;
  label: string;
};

// A row of GET /projects/:projectId/members. userId/roleId are the only fields
// the API contract pins down (they mirror AddProjectMemberDto); the response
// schema isn't published, so name/email/phone are optional and the reader below
// accepts both flat and nested (user/role object) shapes.
export type ProjectMember = {
  userId: string;
  roleId: string;
  roleName?: string;
  name?: string;
  email?: string;
  phone?: string;
};

// A row of GET /users. id/email are required by the backend's user DTO; name is
// optional there, and phone isn't part of it at all — both stay optional here.
export type DirectoryUser = {
  id: string;
  email?: string;
  name?: string;
  phone?: string;
  // Org-level role (e.g. role_organization_admin), when the source sends one.
  // /users has no role; /organizations/me/members rows may carry one.
  roleId?: string;
  roleName?: string;
};

// Org id -> real name, populated whenever orgs are fetched. Lets orgLabel()
// return the human name anywhere, without threading it through every caller.
const orgNames = new Map<string, string>();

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
        startDate: str(pick(p, "start_date", "startDate")),
        endDate: str(pick(p, "end_date", "endDate")),
        alertText: str(pick(p, "alert_text", "alertText")),
        status: str(pick(p, "status", "project_status")),
      };
    })
    .filter((p): p is Project => p !== null);
}

let projectsCache: { data: Project[]; timestamp: number } | null = null;
let projectsFetchPromise: Promise<Project[]> | null = null;

let orgsCache: { data: Organization[]; timestamp: number } | null = null;
let orgsFetchPromise: Promise<Organization[]> | null = null;

let myOrgCache: { data: Organization | null; timestamp: number } | null = null;
let myOrgFetchPromise: Promise<Organization | null> | null = null;

let usersCache: { data: DirectoryUser[]; timestamp: number } | null = null;
let usersFetchPromise: Promise<DirectoryUser[]> | null = null;

const CACHE_TTL_MS = 30_000;

export function invalidateProjectCache(): void {
  projectsCache = null;
  projectsFetchPromise = null;
  orgsCache = null;
  orgsFetchPromise = null;
  myOrgCache = null;
  myOrgFetchPromise = null;
}

// Separate from the project cache: project edits don't change the directory.
// Clears the org-members list too — it's the same population, and the invite
// picker reads it.
export function invalidateUserCache(): void {
  usersCache = null;
  usersFetchPromise = null;
  orgMembersCache = null;
  orgMembersFetchPromise = null;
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

// Exactly UpdateProjectDto (PATCH /projects/:projectId), a PartialType of the
// create DTO. camelCase to match the backend whitelist (it rejects snake_case).
// No organizationId — the DTO has no such field, so a project can't be moved
// between orgs here.
export type UpdateProjectPayload = {
  customerName?: string;
  clientEmail?: string;
  projectManagerUserId?: string;
  projectName?: string;
  location?: string;
  progressPercent?: number;
  daysOnSite?: number;
  daysRemaining?: number;
  amountPaidInr?: number;
  totalBudgetInr?: number;
  alertText?: string;
  // Schedule: both or neither — sending one alone is a 400. ISO date strings
  // ("2026-01-15").
  startDate?: string;
  endDate?: string;
  // Manual, not derived. Must be one of PROJECT_STATUSES or the backend 400s.
  status?: ProjectStatus;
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
  // Both or neither, as above.
  startDate?: string;
  endDate?: string;
  // Defaults to "In Progress" server-side when omitted.
  status?: ProjectStatus;
};

// On a 401, sync the rotated cookie once and retry before surfacing the failure.
export async function fetchWithSessionRetry(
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
  // Drop undefined keys: JSON.stringify omits them anyway, but building the
  // object explicitly keeps an accidental `null` (which fails the DTO's
  // minLength/min validators) from reaching the wire.
  const patch = Object.fromEntries(
    Object.entries(payload).filter(([, v]) => v !== undefined && v !== null)
  );
  if (Object.keys(patch).length === 0) {
    throw new Error("Nothing to update.");
  }

  invalidateProjectCache();
  const res = await fetchWithSessionRetry(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(patch),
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
function toProjectMembers(raw: any): ProjectMember[] {
  const list = Array.isArray(raw)
    ? raw
    : raw?.data ?? raw?.members ?? raw?.items ?? [];
  if (!Array.isArray(list)) return [];

  const pick = (...vals: unknown[]) => {
    for (const v of vals) {
      if (typeof v === "string" && v.trim() !== "") return v.trim();
      if (typeof v === "number") return String(v);
    }
    return undefined;
  };

  return list
    .map((m: any): ProjectMember | null => {
      // The member's user/role may arrive inline or as a nested object.
      const user = m?.user ?? m?.member ?? {};
      const role = m?.role ?? m?.projectRole ?? {};

      const userId = pick(m?.userId, m?.user_id, user?.id, m?.id);
      if (!userId) return null;

      const roleId = pick(m?.roleId, m?.role_id, role?.id, typeof role === "string" ? role : undefined);
      const roleName = pick(role?.name, role?.label, role?.title, m?.roleName, m?.role_name);

      return {
        userId,
        roleId: roleId ?? "",
        roleName,
        name: pick(m?.name, user?.name, user?.fullName, user?.full_name,
          [pick(user?.firstName, user?.first_name), pick(user?.lastName, user?.last_name)].filter(Boolean).join(" ")),
        email: pick(m?.email, user?.email),
        phone: pick(m?.phone, m?.phoneNumber, m?.phone_number, user?.phone, user?.phoneNumber, user?.phone_number),
      };
    })
    .filter((m): m is ProjectMember => m !== null);
}

// GET /projects/:projectId/members — the project's active role assignments.
export async function fetchProjectMembers(projectId: string): Promise<ProjectMember[]> {
  if (!projectId) return [];
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/members`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't load team members");
  const body = await res.json().catch(() => null);
  return toProjectMembers(body);
}

// One row of the payment schedule. `status` is normalised to the three states
// the UI renders; the backend's "Locked" is an upcoming installment.
export type PaymentInstallment = {
  id?: string;
  title: string;
  date: string;
  amount: number;
  status: "paid" | "due" | "upcoming";
};

function toPaymentStatus(raw: unknown): PaymentInstallment["status"] {
  const key = typeof raw === "string" ? raw.toLowerCase() : "";
  if (key === "paid") return "paid";
  if (key === "due") return "due";
  return "upcoming";
}

// The schedule arrives under `milestones`, and every field has both a camelCase
// (local repository) and snake_case (backend) spelling. Read either.
function toPaymentInstallments(raw: any): PaymentInstallment[] {
  const root = raw?.data ?? raw;
  const list = Array.isArray(root) ? root : root?.milestones ?? root?.installments ?? [];
  if (!Array.isArray(list)) return [];

  return list
    .map((row: any): PaymentInstallment | null => {
      if (!row || typeof row !== "object") return null;
      const amount = Number(row.amountInr ?? row.amount_inr ?? row.amount);
      const date = row.date ?? row.dateLabel ?? row.date_label;
      return {
        id: typeof row.id === "string" ? row.id : undefined,
        title: String(row.label ?? row.title ?? "Installment"),
        date: typeof date === "string" && date.trim() !== "" ? date : "—",
        amount: Number.isFinite(amount) ? amount : 0,
        status: toPaymentStatus(row.status),
      };
    })
    .filter((p): p is PaymentInstallment => p !== null);
}

// GET /projects/:projectId/payments — the project's installment schedule.
// Returns [] rather than throwing on a 403: payments are permission-gated, and
// the tab renders its empty state instead of an error.
export async function fetchProjectPayments(projectId: string): Promise<PaymentInstallment[]> {
  if (!projectId) return [];
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/payments`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 403) return [];
  if (!res.ok) throw await mutationError(res, "Couldn't load payments");
  const body = await res.json().catch(() => null);
  return toPaymentInstallments(body);
}

// One BOQ line. `supplier` and `gstInr` have no field in the response — tax is
// only split at the document level — so they stay optional and render "—".
// The amount fields come from the line's rate snapshot, which shows how the
// taxable value was reached: base → +margin → −discount, over a quantity the
// wastage percent has already inflated (`effectiveQuantity`).
export type BoqLine = {
  id?: string;
  projectId?: string;
  materialId?: string;
  // Set when the line came from a saved estimate rather than being added ad hoc.
  estimateId?: string;
  material: string;
  category: string;
  type: string;
  status?: string;
  hsnSac?: string;
  supplier?: string;
  unit: string;
  quantity: number;
  effectiveQuantity: number;
  unitRateInr: number;
  baseInr: number;
  marginInr: number;
  discountInr: number;
  taxableInr?: number;
  gstInr?: number;
  totalInr: number;
  // Editable rate adjustments, mirrored from UpdateBoqLineDto.
  wastagePercent: number;
  marginPercent: number;
  discountPercent: number;
  // Position in the BOQ, and which pricing revision produced the snapshot.
  sortOrder?: number;
  calculationVersion?: number;
  rawQuantity?: number;
  storedEffectiveQuantity?: number;
  assemblyCode?: string;
  sourceCategory?: string;
  confidenceClass?: "DIRECT" | "PARAMETRIC" | "PROVISIONAL" | string;
  lineSource?: "GENERATED" | "MANUAL" | "OVERRIDDEN" | string;
  formulaVersion?: number;
  calculationInputs?: Record<string, unknown>;
  isProvisional?: boolean;
  overrideReason?: string;
  rateProvenance?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

// `gst` is the total tax; cgst/sgst/igst are its split. Intra-state supply
// fills cgst+sgst and leaves igst 0, inter-state the reverse — so a 0 here is a
// real value, not a missing one.
export type BoqTotals = {
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  gst: number;
  grandTotal: number;
  gstRate: number;
};

export type ProjectBoq = { lines: BoqLine[]; totals: BoqTotals | null };

const EMPTY_BOQ: ProjectBoq = { lines: [], totals: null };

// First finite candidate, or undefined — distinguishes "absent" from a real 0.
function boqNum(...candidates: unknown[]): number | undefined {
  for (const c of candidates) {
    if (c === null || c === undefined || c === "") continue;
    const n = Number(c);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function boqStr(...candidates: unknown[]): string | undefined {
  for (const c of candidates) {
    if (typeof c === "string" && c.trim() !== "") return c.trim();
  }
  return undefined;
}

// Lines arrive under `lines`; the totals sit alongside them at the root, not
// in a nested object. Field names are read in both camelCase (local repository)
// and snake_case (backend) spellings.
//
// The backend sends no per-line tax or total: `taxable_amount_inr` is the line's
// pre-tax value, and the tax split exists only at the document level. So the
// line total is the taxable amount (falling back to qty × rate), and per-line
// GST stays undefined — the table renders "—" rather than inventing a share.
function toProjectBoq(raw: any): ProjectBoq {
  const root = raw?.data ?? raw;
  const list = Array.isArray(root) ? root : root?.lines ?? root?.items ?? [];
  if (!Array.isArray(list)) return EMPTY_BOQ;

  const lines = list
    .map((row: any): BoqLine | null => {
      if (!row || typeof row !== "object") return null;
      const quantity = boqNum(row.quantity, row.qty) ?? 0;
      const unitRateInr = boqNum(row.unitRate, row.unit_rate_inr, row.unitRateInr, row.rate) ?? 0;
      const taxableInr = boqNum(row.taxableInr, row.taxable_amount_inr, row.taxable_inr, row.taxable);
      const snap = row.rate_snapshot_json ?? row.rateSnapshotJson ?? {};
      return {
        id: boqStr(row.id),
        materialId: boqStr(row.materialId, row.material_id),
        material: boqStr(row.label, row.material, row.name, row.description) ?? "—",
        category: boqStr(row.category) ?? "—",
        type: boqStr(row.type, row.lineType, row.line_type) ?? "Material",
        status: boqStr(row.status),
        hsnSac: boqStr(row.hsnSac, row.hsn_sac_code, row.hsn_sac, row.hsn, row.sac),
        supplier: boqStr(row.supplier, row.supplierName, row.supplier_name, row.vendor),
        unit: boqStr(row.unit) ?? "—",
        quantity,
        // Quantity after wastage; falls back to the ordered quantity.
        effectiveQuantity: boqNum(snap.effectiveQuantity, row.effective_quantity) ?? quantity,
        unitRateInr,
        baseInr: boqNum(snap.baseAmount, row.base_amount_inr) ?? quantity * unitRateInr,
        marginInr: boqNum(snap.marginAmount, row.marginAmount, row.margin_inr) ?? 0,
        discountInr: boqNum(snap.discountAmount, row.discountAmount, row.discount_inr) ?? 0,
        taxableInr,
        gstInr: boqNum(row.gstInr, row.gst_inr, row.gst),
        totalInr: boqNum(row.total, row.totalInr, row.total_inr) ?? taxableInr ?? quantity * unitRateInr,
        wastagePercent: boqNum(row.wastagePercent, row.wastage_percent) ?? 0,
        marginPercent: boqNum(row.marginPercent, row.margin_percent) ?? 0,
        discountPercent: boqNum(row.discountPercent, row.discount_percent) ?? 0,
        projectId: boqStr(row.projectId, row.project_id),
        estimateId: boqStr(row.estimateId, row.estimate_id),
        sortOrder: boqNum(row.sortOrder, row.sort_order),
        calculationVersion: boqNum(snap.calculationVersion, row.calculation_version),
        rawQuantity: boqNum(row.rawQuantity, row.raw_quantity),
        storedEffectiveQuantity: boqNum(
          row.effectiveQuantity,
          row.effective_quantity,
        ),
        assemblyCode: boqStr(row.assemblyCode, row.assembly_code),
        sourceCategory: boqStr(row.sourceCategory, row.source_category),
        confidenceClass: boqStr(row.confidenceClass, row.confidence_class),
        lineSource: boqStr(row.lineSource, row.line_source),
        formulaVersion: boqNum(row.formulaVersion, row.formula_version),
        calculationInputs:
          row.calculationInputsJson ?? row.calculation_inputs_json ?? undefined,
        isProvisional:
          row.isProvisional === true || row.is_provisional === true,
        overrideReason: boqStr(row.overrideReason, row.override_reason),
        rateProvenance: snap,
        createdAt: boqStr(row.createdAt, row.created_at),
        updatedAt: boqStr(row.updatedAt, row.updated_at),
      };
    })
    .filter((l): l is BoqLine => l !== null);

  // Totals are root-level keys; `totals`/`summary` are tolerated in case the
  // shape changes. A figure the payload omits is derived from the lines so the
  // summary still adds up rather than disappearing.
  const t = root?.totals ?? root?.summary ?? root;
  const subtotal = boqNum(t?.subtotal, t?.sub_total, t?.subTotal)
    ?? lines.reduce((sum, l) => sum + l.totalInr, 0);
  const cgst = boqNum(t?.cgst) ?? 0;
  const sgst = boqNum(t?.sgst) ?? 0;
  const igst = boqNum(t?.igst) ?? 0;
  const gst = boqNum(t?.gst, t?.totalGst, t?.total_gst) ?? cgst + sgst + igst;

  const totals = lines.length === 0 && boqNum(t?.subtotal) === undefined
    ? null
    : {
        subtotal,
        cgst,
        sgst,
        igst,
        gst,
        grandTotal: boqNum(t?.grandTotal, t?.grand_total) ?? subtotal + gst,
        gstRate: boqNum(t?.gstRate, t?.gst_rate) ?? 0,
      };

  return { lines, totals };
}

// GET /projects/:projectId/boq — the project's BOQ estimate.
// Returns an empty BOQ rather than throwing on a 403: the tab is gated by
// boq:view, and it renders its empty state instead of an error.
export async function fetchProjectBoq(projectId: string): Promise<ProjectBoq> {
  if (!projectId) return EMPTY_BOQ;
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/boq`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 403) return EMPTY_BOQ;
  if (!res.ok) throw await mutationError(res, "Couldn't load BOQ");
  const body = await res.json().catch(() => null);
  return toProjectBoq(body);
}

// Exactly CreateBoqLineDto. Rate and totals are resolved server-side from the
// material, so they aren't sent. The three percents are optional and each
// bounded 0–100; omitting one lets the backend apply its own default.
export type NewBoqLinePayload = {
  materialId: string;
  quantity: number;
  wastagePercent?: number;
  marginPercent?: number;
  discountPercent?: number;
};

// POST /projects/:projectId/boq — adds a material line.
export async function addBoqLine(
  projectId: string,
  payload: NewBoqLinePayload
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/boq`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't add BOQ line");
}

// One row of GET /projects/:projectId/estimates. The list endpoint includes a
// line count; `items` is filled in by the detail endpoint.
export type EstimateSummary = {
  id: string;
  projectId?: string;
  // The payload carries no name, so versions identify an estimate: "Version 2".
  version?: number;
  status: string;
  approvedBy?: string;
  approvedAt?: string;
  subtotal?: number;
  gst?: number;
  grandTotal?: number;
  itemCount?: number;
  createdAt?: string;
  updatedAt?: string;
  sourceType?: string;
  plannerSessionId?: string;
  designRevision?: string;
  estimateLevel?: string;
  publishedBy?: string;
  publishedAt?: string;
  rateBookVersion?: string;
  calculationVersion?: number;
  costLowInr?: number;
  costHighInr?: number;
  generatedAt?: string;
  assumptions?: Record<string, unknown>;
  confidenceSummary?: Record<string, unknown>;
  exclusions?: string[];
};

// An estimate plus the draft items the detail endpoint returns. Items reuse
// BoqLine: the two payloads carry the same per-line fields.
export type EstimateDetail = EstimateSummary & {
  items: BoqLine[];
  totals: BoqTotals | null;
};

function toEstimateSummary(row: any): EstimateSummary | null {
  if (!row || typeof row !== "object") return null;
  const id = boqStr(row.id, row.estimateId, row.estimate_id);
  if (!id) return null;
  return {
    id,
    projectId: boqStr(row.projectId, row.project_id),
    version: boqNum(row.version, row.versionNumber, row.version_number),
    // Sent uppercase ("DRAFT"); kept verbatim and cased by the UI.
    status: boqStr(row.status, row.state) ?? "DRAFT",
    approvedBy: boqStr(row.approvedBy, row.approved_by),
    approvedAt: boqStr(row.approvedAt, row.approved_at),
    subtotal: boqNum(row.subtotal, row.sub_total),
    gst: boqNum(row.gst, row.totalGst, row.total_gst),
    grandTotal: boqNum(row.grandTotal, row.grand_total),
    itemCount: boqNum(
      row.itemCount,
      row.item_count,
      row.itemsCount,
      row.lineCount,
      row._count?.boq_lines,
    ),
    createdAt: boqStr(row.createdAt, row.created_at),
    updatedAt: boqStr(row.updatedAt, row.updated_at),
    sourceType: boqStr(row.sourceType, row.source_type),
    plannerSessionId: boqStr(row.plannerSessionId, row.planner_session_id),
    designRevision: boqStr(row.designRevision, row.design_revision),
    estimateLevel: boqStr(row.estimateLevel, row.estimate_level),
    publishedBy: boqStr(row.publishedBy, row.published_by),
    publishedAt: boqStr(row.publishedAt, row.published_at),
    rateBookVersion: boqStr(row.rateBookVersion, row.rate_book_version),
    calculationVersion: boqNum(row.calculationVersion, row.calculation_version),
    costLowInr: boqNum(row.costLowInr, row.cost_low_inr),
    costHighInr: boqNum(row.costHighInr, row.cost_high_inr),
    generatedAt: boqStr(row.generatedAt, row.generated_at),
    assumptions:
      row.assumptionsJson ?? row.assumptions_json ?? undefined,
    confidenceSummary:
      row.confidenceSummaryJson ?? row.confidence_summary_json ?? undefined,
    exclusions: Array.isArray(row.exclusionsJson ?? row.exclusions_json)
      ? (row.exclusionsJson ?? row.exclusions_json).filter(
          (value: unknown): value is string => typeof value === "string",
        )
      : undefined,
  };
}

// Newest first — the list arrives in that order, but nothing guarantees it.
function sortEstimates(list: EstimateSummary[]): EstimateSummary[] {
  return [...list].sort((a, b) => (b.version ?? 0) - (a.version ?? 0));
}

// GET /projects/:projectId/estimates — the project's estimates.
// Returns [] rather than throwing on a 403, matching fetchProjectBoq: the BOQ
// tab is gated by boq:view and renders its empty state instead of an error.
export async function fetchProjectEstimates(projectId: string): Promise<EstimateSummary[]> {
  if (!projectId) return [];
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 403 || res.status === 404) return [];
  if (!res.ok) throw await mutationError(res, "Couldn't load estimates");
  const body = await res.json().catch(() => null);
  const root = body?.data ?? body;
  const list = Array.isArray(root) ? root : root?.estimates ?? root?.items ?? [];
  if (!Array.isArray(list)) return [];
  return sortEstimates(
    list.map(toEstimateSummary).filter((e): e is EstimateSummary => e !== null)
  );
}

// GET /projects/:projectId/estimates/:estimateId — one estimate and its draft
// items. The items carry the same per-line fields as the BOQ, so toProjectBoq
// normalises them and derives the totals when the envelope omits them.
export async function fetchEstimate(
  projectId: string,
  estimateId: string
): Promise<EstimateDetail | null> {
  if (!projectId || !estimateId) return null;
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 403 || res.status === 404) return null;
  if (!res.ok) throw await mutationError(res, "Couldn't load estimate");
  const body = await res.json().catch(() => null);
  return normalizeEstimateDetail(body?.data ?? body, estimateId, projectId);
}

// The estimate carries its items nested under `items`, with the totals as
// root-level siblings (subtotal, cgst, sgst, igst, gst, grandTotal) — exactly
// the BOQ shape, so toProjectBoq normalises both halves. Shared by the GET and
// by the mutations that return the estimate again.
function normalizeEstimateDetail(
  root: any,
  estimateId: string,
  projectId?: string
): EstimateDetail {
  const summary = toEstimateSummary(root) ?? { id: estimateId, projectId, status: "DRAFT" };

  // `lines` is set last so it wins over whatever key the payload used.
  const container = root?.items ?? root?.draftItems ?? root?.draft_items ?? root?.lines;
  const { lines, totals } = toProjectBoq(
    Array.isArray(container) ? { ...root, lines: container } : root
  );

  // `sort_order` is the estimate's own ordering; the array arrives in it, but
  // the field exists precisely so the client doesn't have to trust that.
  lines.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return {
    ...summary,
    items: lines,
    itemCount: summary.itemCount ?? lines.length,
    // Prefer the totals the payload reports over anything derived from lines.
    subtotal: summary.subtotal ?? totals?.subtotal,
    gst: summary.gst ?? totals?.gst,
    grandTotal: summary.grandTotal ?? totals?.grandTotal,
    totals,
  };
}

// Exactly AddEstimateItemDto. `materialId` names a catalogue row; the `custom*`
// fields override what that row would otherwise supply, and stand alone for a
// one-off item that isn't in the catalogue. Percents are bounded 0–100 and
// omitting one lets the backend apply its own default.
export type AddEstimateItemPayload = {
  materialId?: string;
  customLabel?: string;
  customCategory?: string;
  customUnit?: string;
  customRateInr?: number;
  customHsnSacCode?: string;
  quantity: number;
  wastagePercent?: number;
  marginPercent?: number;
  discountPercent?: number;
};

// POST /projects/:projectId/estimates/:estimateId/items — adds a catalogue
// material or a free-text custom item to a draft estimate.
export async function addEstimateItem(
  projectId: string,
  estimateId: string,
  payload: AddEstimateItemPayload
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/items`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  // 409 means the estimate left DRAFT — it was approved, most likely by someone
  // else since this list was loaded. Said plainly rather than as a conflict.
  if (res.status === 409) {
    throw new Error("This estimate is no longer a draft, so items can't be added to it.");
  }
  if (!res.ok) throw await mutationError(res, "Couldn't add estimate item");
}

// Shared shape for the estimate mutations that return the estimate again with
// its items and totals revised.
async function estimateResult(
  res: Response,
  projectId: string,
  estimateId: string,
  fallbackVerb: string
): Promise<EstimateDetail | null> {
  if (!res.ok) throw await mutationError(res, fallbackVerb);
  const body = await res.json().catch(() => null);
  const root = body?.data ?? body;
  if (!root || typeof root !== "object") return null;
  return normalizeEstimateDetail(root, estimateId, projectId);
}

// POST /projects/:projectId/estimates — starts a new empty draft. No body.
export async function startEstimate(projectId: string): Promise<EstimateSummary | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json" },
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't start an estimate");
  const body = await res.json().catch(() => null);
  return toEstimateSummary(body?.data ?? body);
}

// DELETE /projects/:projectId/estimates/:estimateId/items/:lineId — removes one
// item. Returns the estimate with its items and totals updated.
export async function removeEstimateItem(
  projectId: string,
  estimateId: string,
  lineId: string
): Promise<EstimateDetail | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/items/${encodeURIComponent(lineId)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: { accept: "application/json" },
    }
  );
  if (res.status === 409) {
    throw new Error("This estimate is no longer a draft, so its items can't be changed.");
  }
  return estimateResult(res, projectId, estimateId, "Couldn't remove the item");
}

// One saved snapshot of an estimate. `itemsSnapshot` is the frozen item list,
// normalised to the same line shape the live items use.
export type EstimateVersion = {
  id: string;
  snapshotVersion: number;
  subtotalInr?: number;
  grandTotalInr?: number;
  itemsSnapshot: BoqLine[];
  createdAt?: string;
};

function toEstimateVersion(row: any): EstimateVersion | null {
  if (!row || typeof row !== "object") return null;
  const id = boqStr(row.id, row.versionId, row.version_id);
  const snapshotVersion = boqNum(row.snapshotVersion, row.snapshot_version, row.version);
  if (!id && snapshotVersion === undefined) return null;
  const snap = row.itemsSnapshotJson ?? row.items_snapshot_json ?? row.items;
  return {
    id: id ?? `version-${snapshotVersion}`,
    snapshotVersion: snapshotVersion ?? 0,
    subtotalInr: boqNum(row.subtotalInr, row.subtotal_inr, row.subtotal),
    grandTotalInr: boqNum(row.grandTotalInr, row.grand_total_inr, row.grandTotal),
    itemsSnapshot: Array.isArray(snap) ? toProjectBoq({ lines: snap }).lines : [],
    createdAt: boqStr(row.createdAt, row.created_at),
  };
}

// POST /projects/:projectId/estimates/:estimateId/versions — freezes the
// current items and totals as an immutable snapshot. No body.
export async function saveEstimateVersion(
  projectId: string,
  estimateId: string
): Promise<EstimateVersion | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/versions`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json" },
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't save a snapshot");
  const body = await res.json().catch(() => null);
  return toEstimateVersion(body?.data ?? body);
}

// GET /projects/:projectId/estimates/:estimateId/versions — saved snapshots,
// newest first.
export async function fetchEstimateVersions(
  projectId: string,
  estimateId: string
): Promise<EstimateVersion[]> {
  if (!projectId || !estimateId) return [];
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/versions`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 403 || res.status === 404) return [];
  if (!res.ok) throw await mutationError(res, "Couldn't load versions");
  const body = await res.json().catch(() => null);
  const root = body?.data ?? body;
  const list = Array.isArray(root) ? root : root?.versions ?? root?.items ?? [];
  if (!Array.isArray(list)) return [];
  return list
    .map(toEstimateVersion)
    .filter((v): v is EstimateVersion => v !== null)
    .sort((a, b) => b.snapshotVersion - a.snapshotVersion);
}

// What changed between two snapshots. `changedFields` names the fields that
// differ on an item present in both.
export type EstimateComparison = {
  versionA: number;
  versionB: number;
  itemsAdded: BoqLine[];
  itemsRemoved: BoqLine[];
  itemsChanged: { id: string; label: string; changedFields: string[] }[];
};

// GET /projects/:projectId/estimates/:estimateId/versions/:a/compare/:b
export async function compareEstimateVersions(
  projectId: string,
  estimateId: string,
  versionA: number,
  versionB: number
): Promise<EstimateComparison | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/versions/${versionA}/compare/${versionB}`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 403 || res.status === 404) return null;
  if (!res.ok) throw await mutationError(res, "Couldn't compare versions");
  const body = await res.json().catch(() => null);
  const root = body?.data ?? body;
  if (!root || typeof root !== "object") return null;

  const lines = (v: unknown) => (Array.isArray(v) ? toProjectBoq({ lines: v }).lines : []);
  const changed = Array.isArray(root.itemsChanged ?? root.items_changed)
    ? (root.itemsChanged ?? root.items_changed)
    : [];

  return {
    // The endpoint echoes each side as an object or a bare number.
    versionA: boqNum(root.versionA?.snapshot_version, root.versionA?.snapshotVersion, root.versionA) ?? versionA,
    versionB: boqNum(root.versionB?.snapshot_version, root.versionB?.snapshotVersion, root.versionB) ?? versionB,
    itemsAdded: lines(root.itemsAdded ?? root.items_added),
    itemsRemoved: lines(root.itemsRemoved ?? root.items_removed),
    itemsChanged: changed.map((c: any) => ({
      id: boqStr(c?.id) ?? "",
      label: boqStr(c?.label, c?.material, c?.name) ?? "—",
      changedFields: Array.isArray(c?.changedFields ?? c?.changed_fields)
        ? (c.changedFields ?? c.changed_fields).map(String)
        : [],
    })),
  };
}

// A client's request for changes on an estimate. Only one may be OPEN at a
// time, and an open one blocks approval.
export type EstimateChangeRequest = {
  id: string;
  estimateId?: string;
  reason: string;
  status: string;
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNote?: string;
  createdAt?: string;
};

function toChangeRequest(row: any): EstimateChangeRequest | null {
  if (!row || typeof row !== "object") return null;
  const id = boqStr(row.id, row.changeRequestId, row.change_request_id);
  if (!id) return null;
  return {
    id,
    estimateId: boqStr(row.estimateId, row.estimate_id),
    reason: boqStr(row.reason, row.note, row.message) ?? "—",
    status: boqStr(row.status, row.state) ?? "OPEN",
    resolvedBy: boqStr(row.resolvedBy, row.resolved_by),
    resolvedAt: boqStr(row.resolvedAt, row.resolved_at),
    resolutionNote: boqStr(row.resolutionNote, row.resolution_note),
    createdAt: boqStr(row.createdAt, row.created_at),
  };
}

// GET /projects/:projectId/estimates/:estimateId/change-requests
export async function fetchChangeRequests(
  projectId: string,
  estimateId: string
): Promise<EstimateChangeRequest[]> {
  if (!projectId || !estimateId) return [];
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/change-requests`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    }
  );
  if (res.status === 403 || res.status === 404) return [];
  if (!res.ok) throw await mutationError(res, "Couldn't load change requests");
  const body = await res.json().catch(() => null);
  const root = body?.data ?? body;
  const list = Array.isArray(root) ? root : root?.changeRequests ?? root?.items ?? [];
  if (!Array.isArray(list)) return [];
  return list
    .map(toChangeRequest)
    .filter((c): c is EstimateChangeRequest => c !== null);
}

// POST …/change-requests — the client's reason for not approving.
export async function requestEstimateChanges(
  projectId: string,
  estimateId: string,
  reason: string
): Promise<EstimateChangeRequest | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/request-changes`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ reason }),
    }
  );
  if (res.status === 409) {
    throw new Error("A change request is already open on this estimate.");
  }
  // The raw body names both ids, which means nothing to a client. It happens
  // when the estimate has been deleted or the page is holding a stale one.
  if (res.status === 404) {
    throw new Error("This estimate is no longer available. Refresh and try again.");
  }
  if (!res.ok) throw await mutationError(res, "Couldn't request changes");
  const body = await res.json().catch(() => null);
  return toChangeRequest(body?.data ?? body);
}

// POST …/change-requests/:crId/resolve — clears the banner and unblocks the
// client's approve action. The note is optional.
export async function resolveChangeRequest(
  projectId: string,
  estimateId: string,
  changeRequestId: string,
  resolutionNote?: string
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/change-requests/${encodeURIComponent(changeRequestId)}/resolve`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      // Omitted entirely when blank — the field is optional, not nullable.
      body: JSON.stringify(resolutionNote?.trim() ? { resolutionNote: resolutionNote.trim() } : {}),
    }
  );
  if (res.status === 409) {
    throw new Error("This change request has already been resolved.");
  }
  if (!res.ok) throw await mutationError(res, "Couldn't resolve the change request");
}

// POST /projects/:projectId/estimates/:estimateId/approve — locks the estimate.
// Its items then also appear in the project's BOQ. Optionally raises one
// payment request for the full amount.
export async function approveEstimate(
  projectId: string,
  estimateId: string,
  createPaymentMilestones?: boolean
): Promise<EstimateDetail | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/estimates/${encodeURIComponent(estimateId)}/approve`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(createPaymentMilestones ? { createPaymentMilestones: true } : {}),
    }
  );
  if (res.status === 409) {
    throw new Error(
      "This estimate can't be approved — it's already approved, or a change request is still open."
    );
  }
  // See requestEstimateChanges: the raw 404 names both ids and reads as a bug.
  if (res.status === 404) {
    throw new Error("This estimate is no longer available. Refresh and try again.");
  }
  return estimateResult(res, projectId, estimateId, "Couldn't approve the estimate");
}

// Exactly UpdateBoqLineDto. Unlike the create DTO, `quantity` is required here
// even when it hasn't changed — the percents stay optional and bounded 0–100.
export type UpdateBoqLinePayload = {
  quantity: number;
  wastagePercent?: number;
  marginPercent?: number;
  discountPercent?: number;
};

// PATCH /projects/:projectId/boq/:lineId — edits one line.
export async function updateBoqLine(
  projectId: string,
  lineId: string,
  payload: UpdateBoqLinePayload
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/boq/${encodeURIComponent(lineId)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't update BOQ line");
}

// DELETE /projects/:projectId/boq/:lineId — removes the line outright.
export async function removeBoqLine(projectId: string, lineId: string): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/boq/${encodeURIComponent(lineId)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: { accept: "application/json" },
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't remove BOQ line");
}

// Exactly CreatePaymentMilestoneDto. `status` has no "Paid" — the enum is
// Due | Locked, since a milestone is only settled by confirming a payment
// against it, never at creation.
export type NewPaymentMilestonePayload = {
  label: string;
  dateLabel: string;
  amountInr: number;
  status?: "Due" | "Locked";
  certificationNote?: string;
  sortOrder?: number;
};

// POST /projects/:projectId/payments/milestones — adds one installment.
// Optional fields are omitted rather than sent blank: the DTO defaults status to
// Locked and sortOrder to the next free position, and "" fails validation.
export async function createPaymentMilestone(
  projectId: string,
  payload: NewPaymentMilestonePayload
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/payments/milestones`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't create milestone");
}

// Exactly UpdatePaymentMilestoneDto — every field optional, since PATCH is
// partial. Same Due | Locked enum as create: "Paid" is reached by confirming a
// payment, not by editing.
export type UpdatePaymentMilestonePayload = Partial<NewPaymentMilestonePayload>;

// PATCH /projects/:projectId/payments/milestones/:milestoneId — edits one
// installment. Only the keys passed are sent, so untouched fields keep their
// stored values.
export async function updatePaymentMilestone(
  projectId: string,
  milestoneId: string,
  payload: UpdatePaymentMilestonePayload
): Promise<void> {
  if (Object.keys(payload).length === 0) throw new Error("Nothing to update.");
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/payments/milestones/${encodeURIComponent(milestoneId)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't update milestone");
}

// Exactly CreatePaymentIntentDto. `milestoneId` is optional — omitting it lets
// the backend target whichever milestone is currently due.
export type PaymentMethod = "upi" | "neft" | "emi" | "cash";

export type NewPaymentIntentPayload = {
  method: PaymentMethod;
  milestoneId?: string;
};

// The raised request, as read back from the create response. `id` is what the
// confirm endpoint is keyed on, so a response without one can't be settled.
export type PaymentIntent = {
  id?: string;
  milestoneId?: string;
  amountInr?: number;
  method?: string;
  status?: string;
  createdAt?: string;
};

// Both spellings again: camelCase locally, snake_case from the backend.
function toPaymentIntent(raw: any): PaymentIntent {
  const row = raw?.data ?? raw?.intent ?? raw ?? {};
  const amount = Number(row.amountInr ?? row.amount_inr ?? row.amount);
  const str = (v: unknown) =>
    typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
  return {
    id: str(row.id ?? row.intentId ?? row.intent_id ?? row.paymentIntentId ?? row.payment_intent_id),
    milestoneId: str(row.milestoneId ?? row.milestone_id ?? row.paymentMilestoneId ?? row.payment_milestone_id),
    amountInr: Number.isFinite(amount) ? amount : undefined,
    method: str(row.method),
    status: str(row.status),
    createdAt: str(row.createdAt ?? row.created_at),
  };
}

// POST /projects/:projectId/payments/intents — raises a payment request and
// returns the created intent, whose id the confirm endpoint needs.
export async function createPaymentIntent(
  projectId: string,
  payload: NewPaymentIntentPayload
): Promise<PaymentIntent> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/payments/intents`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't create payment request");
  const body = await res.json().catch(() => null);
  return toPaymentIntent(body);
}

// POST /projects/:projectId/payments/intents/:intentId/confirm — settles a
// raised request. No body; the intent already carries the milestone and amount.
export async function confirmPaymentIntent(
  projectId: string,
  intentId: string
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/payments/intents/${encodeURIComponent(intentId)}/confirm`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json" },
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't confirm payment");
}

function toDirectoryUsers(raw: any): DirectoryUser[] {
  const list = Array.isArray(raw)
    ? raw
    // `members` covers /organizations/me/members, which shares this reader.
    : raw?.data ?? raw?.users ?? raw?.members ?? raw?.items ?? [];
  if (!Array.isArray(list)) return [];

  const pick = (...vals: unknown[]) => {
    for (const v of vals) {
      if (typeof v === "string" && v.trim() !== "") return v.trim();
      if (typeof v === "number") return String(v);
    }
    return undefined;
  };

  return list
    .map((row: any): DirectoryUser | null => {
      // An org-membership row may wrap the person rather than being one, so
      // fields are read from the row first, then the nested user.
      const u = row?.user ?? row?.member ?? {};
      const id = pick(row?.userId, row?.user_id, row?.id, u?.id);
      if (!id) return null;
      return {
        id,
        email: pick(
          row?.email, row?.emailAddress, row?.email_address,
          u?.email, u?.emailAddress, u?.email_address
        ),
        name: pick(
          row?.name, row?.fullName, row?.full_name, row?.displayName,
          [pick(row?.firstName, row?.first_name), pick(row?.lastName, row?.last_name)].filter(Boolean).join(" "),
          u?.name, u?.fullName, u?.full_name, u?.displayName,
          [pick(u?.firstName, u?.first_name), pick(u?.lastName, u?.last_name)].filter(Boolean).join(" ")
        ),
        phone: pick(
          row?.phone, row?.phoneNumber, row?.phone_number, row?.mobile,
          u?.phone, u?.phoneNumber, u?.phone_number
        ),
        // The role may arrive inline or as a nested object, same as project members.
        roleId: pick(
          row?.roleId, row?.role_id, row?.role?.id,
          typeof row?.role === "string" ? row.role : undefined
        ),
        roleName: pick(row?.roleName, row?.role_name, row?.role?.name, row?.role?.label),
      };
    })
    .filter((u): u is DirectoryUser => u !== null);
}

// GET /users — the full user directory. Members only carry userId/roleId, so
// this is what resolves an assignment into a real name, email and phone.
export async function fetchUsers(): Promise<DirectoryUser[]> {
  if (usersCache && Date.now() - usersCache.timestamp < CACHE_TTL_MS) {
    return usersCache.data;
  }
  if (usersFetchPromise) return usersFetchPromise;

  usersFetchPromise = (async () => {
    try {
      const res = await fetchWithSessionRetry("/api/v1/users", {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      // Listing users is admin-only; a 403 here shouldn't fail the caller, it
      // just means names can't be enriched.
      if (!res.ok) return [];
      const body = await res.json().catch(() => null);
      const data = toDirectoryUsers(body);
      usersCache = { data, timestamp: Date.now() };
      return data;
    } catch {
      return [];
    } finally {
      usersFetchPromise = null;
    }
  })();
  return usersFetchPromise;
}

// GET /projects/:id doesn't return client_email or project_manager_user_id, so
// the edit form can't prefill them from the project alone. Both are recoverable
// from the role assignments: the manager is whoever holds the project-manager
// role, and the client email is the client/homeowner's. Returns undefined for a
// field it can't determine, so the caller can leave that input blank rather than
// filling it with a guess.
export async function fetchProjectContacts(
  projectId: string
): Promise<{
  projectManagerUserId?: string;
  clientEmail?: string;
  // GET /projects carries customer_name but no phone, so the client's number
  // only exists on their member record.
  clientName?: string;
  clientPhone?: string;
}> {
  if (!projectId) return {};
  try {
    const members = await fetchProjectMembersWithUsers(projectId);

    const pm = members.find((m) => m.roleId === PROJECT_MANAGER_ROLE_ID);
    // The client's role id isn't in the assignable six (it comes with the
    // project), so match on either the id or the name the API sends.
    const client = members.find(
      (m) =>
        /client|homeowner/i.test(m.roleId ?? "") || /client|homeowner/i.test(m.roleName ?? "")
    );

    return {
      projectManagerUserId: pm?.userId,
      clientEmail: client?.email,
      clientName: client?.name,
      clientPhone: client?.phone,
    };
  } catch {
    return {};
  }
}

let orgMembersCache: { data: DirectoryUser[]; timestamp: number } | null = null;
let orgMembersFetchPromise: Promise<DirectoryUser[]> | null = null;

// GET /organizations/me/members — the caller's org's active members. Preferred
// over /users for the invite picker: a project member must already belong to the
// organization, and this needs no platform-admin permission.
export async function fetchOrgMembers(): Promise<DirectoryUser[]> {
  if (orgMembersCache && Date.now() - orgMembersCache.timestamp < CACHE_TTL_MS) {
    return orgMembersCache.data;
  }
  if (orgMembersFetchPromise) return orgMembersFetchPromise;

  orgMembersFetchPromise = (async () => {
    try {
      const res = await fetchWithSessionRetry("/api/v1/organizations/me/members", {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) return [];
      const body = await res.json().catch(() => null);
      // Same row shape as /users (id + name/email), so it reuses that reader.
      const data = toDirectoryUsers(body);
      orgMembersCache = { data, timestamp: Date.now() };
      return data;
    } catch {
      return [];
    } finally {
      orgMembersFetchPromise = null;
    }
  })();
  return orgMembersFetchPromise;
}

// PATCH /users/:id — UpdateUserDto accepts name and email. Only the keys the
// caller passes are sent, so a blank field means "leave unchanged".
export async function updateUser(
  userId: string,
  payload: { name?: string; email?: string }
): Promise<void> {
  const body = Object.fromEntries(
    Object.entries(payload).filter(([, v]) => typeof v === "string" && v.trim() !== "")
  );
  if (Object.keys(body).length === 0) throw new Error("Nothing to update.");

  const res = await fetchWithSessionRetry(`/api/v1/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await mutationError(res, "Couldn't update this member");
  invalidateUserCache();
}

// DELETE /users/:id — removes the user account, not just an org membership.
export async function deleteUser(userId: string): Promise<void> {
  const res = await fetchWithSessionRetry(`/api/v1/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
    credentials: "include",
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw await mutationError(res, "Couldn't remove this member");
  invalidateUserCache();
}

// Members joined to their identity. Two directories are consulted:
// /organizations/me/members (org-scoped, readable by any member) and /users
// (admin-only). The member's own fields win, then the org list, then /users —
// so a caller who can't list users still gets real names, and whichever source
// carries a phone number supplies it.
export async function fetchProjectMembersWithUsers(projectId: string): Promise<ProjectMember[]> {
  const [members, orgMembers, users] = await Promise.all([
    fetchProjectMembers(projectId),
    fetchOrgMembers(),
    fetchUsers(),
  ]);
  if (orgMembers.length === 0 && users.length === 0) return members;

  const byOrg = new Map(orgMembers.map((u) => [u.id, u]));
  const byUser = new Map(users.map((u) => [u.id, u]));

  return members.map((m) => {
    const o = byOrg.get(m.userId);
    const u = byUser.get(m.userId);
    if (!o && !u) return m;
    return {
      ...m,
      name: m.name ?? o?.name ?? u?.name,
      email: m.email ?? o?.email ?? u?.email,
      phone: m.phone ?? o?.phone ?? u?.phone,
    };
  });
}

// POST /projects/:projectId/members — assign an org member a project role.
export async function addProjectMember(
  projectId: string,
  payload: { userId: string; roleId: string }
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/members`,
    {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't add this member");
}

// PATCH /projects/:projectId/members/:userId — change an existing assignment's role.
export async function updateProjectMemberRole(
  projectId: string,
  userId: string,
  roleId: string
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ roleId }),
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't update this member's role");
}

// DELETE /projects/:projectId/members/:userId — revoke the assignment.
export async function removeProjectMember(
  projectId: string,
  userId: string
): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(userId)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: { accept: "application/json" },
    }
  );
  if (!res.ok) throw await mutationError(res, "Couldn't remove this member");
}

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
      // The endpoint returns one project, but the envelope varies: a bare
      // object, {data: object}, or {data: [object]}. Normalise to an array
      // first — handing toProjects a non-array `data` yields no rows, which
      // would silently fall through to the list scan below.
      const row = body?.data ?? body;
      const [project] = toProjects({ data: Array.isArray(row) ? row : [row] });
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
