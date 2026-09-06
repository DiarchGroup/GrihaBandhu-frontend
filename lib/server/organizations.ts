import { cache } from "react";
import { backendGet } from "./backend";
import { isPlatformAdmin } from "./platform-admin";

// A row of GET /api/v1/organizations, as the platform-admin view renders it.
// projectCount/inProgressCount come from the per-org projects endpoint below,
// and stay undefined when that call fails so the UI can show "—" rather than 0.
export type PlatformOrganization = {
  id: string;
  name: string;
  createdAt?: string;
  projectCount?: number;
  inProgressCount?: number;
};

function str(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (typeof value === "number") return String(value);
  return undefined;
}

// Backend responses are untrusted: keep only rows with an id and drop the rest.
function toOrganizations(raw: unknown): PlatformOrganization[] {
  const root: any = raw;
  const list = Array.isArray(root)
    ? root
    : root?.data ?? root?.organizations ?? root?.items ?? [];
  if (!Array.isArray(list)) return [];

  return list
    .map((o: any): PlatformOrganization | null => {
      const id = str(o?.id ?? o?.organizationId ?? o?.organization_id ?? o?.orgId ?? o?.org_id);
      if (!id) return null;
      return {
        id,
        name:
          str(o?.organization_name ?? o?.organizationName ?? o?.name ?? o?.title) ??
          id,
        createdAt: str(o?.createdAt ?? o?.created_at),
      };
    })
    .filter((o): o is PlatformOrganization => o !== null);
}

export type OrganizationsResult =
  | { ok: true; organizations: PlatformOrganization[] }
  | { ok: false; reason: "forbidden" | "unavailable" };

// GET /api/v1/organizations — the platform-wide org list. Platform-admin only;
// every other caller 403s, so this refuses before sending rather than after.
// Unlike lib/projects' fetchOrganizations, there is no /organizations/me
// fallback: this view exists to show the real list or say why it cannot.
export const fetchAllOrganizations = cache(
  async function fetchAllOrganizations(): Promise<OrganizationsResult> {
    if (!(await isPlatformAdmin())) return { ok: false, reason: "forbidden" };

    try {
      const raw = await backendGet<unknown>("/api/v1/organizations");
      return { ok: true, organizations: toOrganizations(raw) };
    } catch {
      return { ok: false, reason: "unavailable" };
    }
  }
);

// GET /api/v1/organizations/:id/projects for one org. Platform-admin only, like
// the list itself. Returns null on failure so a single bad org does not make the
// whole page look like it has no projects.
async function fetchOrgProjectCounts(
  organizationId: string
): Promise<{ total: number; inProgress: number } | null> {
  try {
    const raw = await backendGet<any>(
      `/api/v1/organizations/${encodeURIComponent(organizationId)}/projects`
    );
    const list = Array.isArray(raw) ? raw : raw?.data ?? raw?.projects ?? raw?.items ?? [];
    if (!Array.isArray(list)) return null;
    const inProgress = list.filter((p: any) =>
      String(p?.status ?? "").toLowerCase().includes("progress")
    ).length;
    return { total: list.length, inProgress };
  } catch {
    return null;
  }
}

// The org list with per-org project counts, fanned out in parallel. One call per
// org: the backend exposes no aggregate, and the list is small enough that the
// round-trips are cheaper than a second page load.
export const fetchOrganizationsWithCounts = cache(
  async function fetchOrganizationsWithCounts(): Promise<OrganizationsResult> {
    const result = await fetchAllOrganizations();
    if (!result.ok) return result;

    const organizations = await Promise.all(
      result.organizations.map(async (org) => {
        const counts = await fetchOrgProjectCounts(org.id);
        return counts
          ? { ...org, projectCount: counts.total, inProgressCount: counts.inProgress }
          : org;
      })
    );

    return { ok: true, organizations };
  }
);
