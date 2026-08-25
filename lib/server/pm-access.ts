import { cache } from "react";
import { isAdminUser, isProjectManagerAccess } from "@/lib/roles";
import type { SessionUser } from "./auth";
import { fetchProjectAccess } from "./project-access";
import { resolveProjectId } from "./current-project";

// A PM is "member" at the org level, so only the project role separates them
// from a customer. Cached per request: the layout and the page both ask.
export const isProjectManager = cache(async function isProjectManager(): Promise<boolean> {
  const projectId = await resolveProjectId();
  if (!projectId) return false;
  const access = await fetchProjectAccess(projectId);
  return access.ok && isProjectManagerAccess(access.data);
});

// Landing route after login. Async: only admins resolve without a backend call.
export async function resolveHomeRoute(user: SessionUser | null | undefined): Promise<string> {
  if (isAdminUser(user)) return "/admin-dashboard";
  return (await isProjectManager()) ? "/pm-dashboard" : "/dashboard";
}
