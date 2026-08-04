import { cache } from "react";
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
export async function resolveProjectId(
  searchParams?: Record<string, string | string[] | undefined>
): Promise<string> {
  const fromUrl = searchParams?.project;
  const explicit = Array.isArray(fromUrl) ? fromUrl[0] : fromUrl;
  if (explicit && explicit.trim() !== "") return explicit.trim();

  return fetchAssignedProjectId();
}
