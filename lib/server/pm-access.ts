import { cache } from "react";
import { isOrgAdminUser, isProjectManagerAccess } from "@/lib/roles";
import type { SessionUser } from "./auth";
import { fetchProjectAccess } from "./project-access";
import { resolveProjectId } from "./current-project";
import { isPlatformAdmin } from "./platform-admin";
import { isSiteSupervisor } from "./supervisor-access";
import { isArchitectDesigner } from "./architect-access";
import { isEngineerConsultant } from "./engineer-access";
import { isFinanceUser } from "./finance-access";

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
  // Checked before isOrgAdminUser: a platform admin also satisfies that, and
  // would otherwise land on the orgadmin dashboard.
  if (await isPlatformAdmin()) return "/platformadmin-overview";
  if (isOrgAdminUser(user)) return "/orgadmin-dashboard";
  if (await isProjectManager()) return "/pm-dashboard";
  // PM first: someone holding several project roles gets the widest section.
  if (await isSiteSupervisor()) return "/sitesv-dashboard";
  if (await isFinanceUser()) return "/finance-dashboard";
  if (await isArchitectDesigner()) return "/design-dashboard";
  if (await isEngineerConsultant()) return "/engg-dashboard";
  return "/dashboard";
}
