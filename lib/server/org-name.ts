import { cache } from "react";
import { backendGet } from "./backend";
import { isPlatformAdmin } from "./platform-admin";
import { orgLabel } from "@/lib/projects";

// Resolve an org's human name from the backend. Uses the list endpoint
// (GET /api/v1/organizations) — proven to return names — and matches by id.
// Falls back to the derived label ("Org XXXXXXXX") only if that fails.
export const resolveOrgName = cache(async function resolveOrgName(organizationId: string | undefined | null): Promise<string> {
  if (!organizationId) return "—";
  const fallback = orgLabel(organizationId);

  // Try the user's own organization endpoint first (/api/v1/organizations/me)
  try {
    const rawMe = await backendGet<any>(`/api/v1/organizations/me`);
    const data = rawMe?.data ?? rawMe;
    if (data) {
      const id = data?.id ?? data?.organizationId ?? data?.organization_id ?? data?.orgId ?? data?.org_id;
      const name = data?.organization_name ?? data?.organizationName ?? data?.name ?? data?.title;
      if (name && (!organizationId || String(id) === String(organizationId))) {
        return String(name);
      }
    }
  } catch {
    /* fall through to platform-admin list endpoint */
  }

  // Fall back to the platform list endpoint (GET /api/v1/organizations). It is
  // platform-admin-only: an org admin or PM gets a 403, so skip the call for
  // them and use the derived label instead of firing a request that must fail.
  if (!(await isPlatformAdmin())) return fallback;

  try {
    const raw = await backendGet<any>(`/api/v1/organizations`);
    const list: any[] = Array.isArray(raw)
      ? raw
      : raw?.data ?? raw?.organizations ?? raw?.items ?? [];
    const match = list.find((o) => {
      const id = o?.id ?? o?.organizationId ?? o?.organization_id ?? o?.orgId ?? o?.org_id;
      return String(id) === organizationId;
    });
    const name =
      match?.organization_name ?? match?.organizationName ?? match?.name ?? match?.title;
    return name ? String(name) : fallback;
  } catch {
    return fallback;
  }
});
