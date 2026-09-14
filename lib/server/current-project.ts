import { cache } from "react";
import { cookies } from "next/headers";
import { backendFetch } from "./project-access";

// GET /projects lists the caller's whole ORGANIZATION; /projects/mine lists only
// the projects the caller is actually assigned to. Customers need the latter —
// the org list either 403s for them or names projects they cannot open.
const MINE_PATH = "/api/v1/projects/mine";

// /projects/mine returns a bare array of project rows with a plain `id`.
// backendFetch already unwraps a { data } envelope if one ever appears.
function firstProjectId(raw: unknown): string {
  const list = Array.isArray(raw) ? raw : [];
  for (const p of list) {
    const id = (p as any)?.id;
    if (typeof id === "string" && id.trim() !== "") return id.trim();
  }
  return "";
}

// The caller's assigned projects, in backend order. Cached per request so the
// portal layout and the dashboard page share one call.
const fetchAssignedProjectId = cache(async function fetchAssignedProjectId(): Promise<string> {
  const res = await backendFetch(MINE_PATH);
  return res.ok ? firstProjectId(res.data) : "";
});

// The projectId the portal renders. Prefers an explicit ?project= (deep links
// and the admin scope selector), else the caller's first assigned project.
//
// It deliberately does NOT read a project id off the session: /auth/me returns
// identity and permissions only, so trusting it silently produced a placeholder
// id and a bogus "no access to this project" screen.
function isProjectDeletedCookie(store: any, pid: string): boolean {
  if (!pid || !store || typeof store.get !== "function") return false;
  return (
    store.get(`grb_deleted_project_${encodeURIComponent(pid)}`)?.value === "true" ||
    store.get(`grb_deleted_project_${pid}`)?.value === "true"
  );
}

// The projectId the portal renders. Prefers an explicit ?project= (deep links
// and the admin scope selector), else the caller's first assigned project.
//
// It deliberately does NOT read a project id off the session: /auth/me returns
// identity and permissions only, so trusting it silently produced a placeholder
// id and a bogus "no access to this project" screen.
export async function resolveProjectId(
  searchParams?: Record<string, string | string[] | undefined>
): Promise<string> {
  const fromUrl = searchParams?.project;
  const explicit = Array.isArray(fromUrl) ? fromUrl[0] : fromUrl;
  if (explicit && explicit.trim() !== "") return explicit.trim();

  // Fast check: if the user/admin actively created or selected an admin project in cookies,
  // resolve it immediately so it loads with zero network latency and no stalls.
  try {
    const store = await cookies();
    if (typeof store?.get === "function") {
      const lastAdminPid = store.get("grb_last_admin_project")?.value?.trim();
      if (lastAdminPid) {
        const decoded = decodeURIComponent(lastAdminPid);
        if (
          !isProjectDeletedCookie(store, decoded) &&
          (store.get(`grb_admin_project_${decoded}`)?.value === "true" ||
            store.get(`grb_details_filled_${decoded}`)?.value === "true")
        ) {
          return decoded;
        }
      }
      const cookiePid = store.get("grihabandhu_active_project_id")?.value?.trim();
      if (cookiePid) {
        const decoded = decodeURIComponent(cookiePid);
        if (
          !isProjectDeletedCookie(store, decoded) &&
          (store.get(`grb_admin_project_${decoded}`)?.value === "true" ||
            store.get(`grb_details_filled_${decoded}`)?.value === "true")
        ) {
          return decoded;
        }
      }
    }
  } catch {}

  const assigned = await fetchAssignedProjectId();
  if (assigned && !isProjectDeletedCookie(await cookies().catch(() => null), assigned)) return assigned;

  // Fallback to active admin-created project cookie if assigned list is empty
  try {
    const store = await cookies();
    if (typeof store?.get === "function") {
      const lastAdminPid = store.get("grb_last_admin_project")?.value?.trim();
      if (lastAdminPid) {
        const decoded = decodeURIComponent(lastAdminPid);
        if (!isProjectDeletedCookie(store, decoded)) return decoded;
      }
      const cookiePid = store.get("grihabandhu_active_project_id")?.value?.trim();
      if (cookiePid) {
        const decoded = decodeURIComponent(cookiePid);
        if (!isProjectDeletedCookie(store, decoded)) return decoded;
      }
    }
  } catch {}

  return "";
}
