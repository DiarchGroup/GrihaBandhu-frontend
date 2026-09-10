import { PLATFORM_ADMIN_EMAIL } from "./platform-admin-email";

// Raw org-role from /auth/me, verbatim. "superadmin" is the one synthetic value.
export type Role = string;

type RoleContext = {
  email?: string | null;
  orgRoles?: string[];
  isPlatformAdmin?: boolean;
};

// Wire value from /auth/me — the backend owns this string, do not rename it.
const PLATFORM_ADMIN_ROLE = "superadmin";

// Backend org-role values that get the orgadmin section; everyone else is a
// customer on the portal. Wire values — not ours to rename.
const ORG_ADMIN_ROLES: readonly string[] = [PLATFORM_ADMIN_ROLE, "admin", "owner", "manager"];

export function isOrgAdminUser(user: RoleContext | null | undefined): boolean {
  return ORG_ADMIN_ROLES.includes(getRoleFromUser(user));
}

// Platform admin wins, then the first org role, then an email fallback.
export function getRoleFromUser(user: RoleContext | null | undefined): Role {
  if (!user) return "";

  if (user.isPlatformAdmin === true) return PLATFORM_ADMIN_ROLE;

  const orgRole = user.orgRoles?.find((r) => typeof r === "string" && r.trim() !== "");
  if (orgRole) return orgRole.trim().toLowerCase();

  return getRole(user.email);
}

// Only reached when the caller has no org roles at all.
function getRole(email: string | null | undefined): Role {
  const e = email?.toLowerCase().trim();
  if (!e) return "";
  if (e === PLATFORM_ADMIN_EMAIL) return PLATFORM_ADMIN_ROLE;
  return "";
}

export function isPlatformAdminUser(user: RoleContext | null | undefined): boolean {
  return getRoleFromUser(user) === PLATFORM_ADMIN_ROLE;
}

// Sync landing route. A PM needs resolveHomeRoute() — see lib/server/pm-access.
export function homeRouteForUser(user: RoleContext | null | undefined): string {
  // Before isOrgAdminUser: a platform admin satisfies that too, and would
  // otherwise be sent to the orgadmin dashboard.
  if (isPlatformAdminUser(user)) return "/platformadmin-overview";
  return isOrgAdminUser(user) ? "/orgadmin-dashboard" : "/dashboard";
}

// Project role id from /projects/:id/me — never present in /auth/me.
export const PROJECT_MANAGER_ROLE = "role_project_manager";

// A PM's org role is just "member", so this reads the project role instead.
export function isProjectManagerAccess(
  access: { project?: { roles?: Array<{ id: string; name: string }> } } | null | undefined
): boolean {
  return (
    access?.project?.roles?.some(
      (r) => r.id === PROJECT_MANAGER_ROLE || r.name?.toLowerCase().trim() === "project manager"
    ) === true
  );
}

// Project role id from /projects/:id/me — never present in /auth/me.
export const ARCHITECT_DESIGNER_ROLE = "role_architect_designer";

// Like a PM, an architect is "member" at the org level, so the project role is
// the only thing that identifies them.
export function isArchitectDesignerAccess(
  access: { project?: { roles?: Array<{ id: string; name: string }> } } | null | undefined
): boolean {
  return (
    access?.project?.roles?.some(
      (r) =>
        r.id === ARCHITECT_DESIGNER_ROLE ||
        r.name?.toLowerCase().trim() === "architect/designer"
    ) === true
  );
}

// Project role id from /projects/:id/me — never present in /auth/me.
export const ENGINEER_CONSULTANT_ROLE = "role_engineer_consultant";

// Like a PM, an engineer is "member" at the org level, so the project role is
// the only thing that identifies them.
export function isEngineerConsultantAccess(
  access: { project?: { roles?: Array<{ id: string; name: string }> } } | null | undefined
): boolean {
  return (
    access?.project?.roles?.some(
      (r) =>
        r.id === ENGINEER_CONSULTANT_ROLE ||
        r.name?.toLowerCase().trim() === "engineer/consultant"
    ) === true
  );
}

// Project role id from /projects/:id/me — never present in /auth/me.
export const SITE_SUPERVISOR_ROLE = "role_site_supervisor";

// Like a PM, a supervisor is "member" at the org level, so the project role is
// the only thing that identifies them.
export function isSiteSupervisorAccess(
  access: { project?: { roles?: Array<{ id: string; name: string }> } } | null | undefined
): boolean {
  return (
    access?.project?.roles?.some(
      (r) => r.id === SITE_SUPERVISOR_ROLE || r.name?.toLowerCase().trim() === "site supervisor"
    ) === true
  );
}

// Project role id from /projects/:id/me — never present in /auth/me.
export const FINANCE_USER_ROLE = "role_finance_user";

// Like a PM, a finance user is "member" at the org level, so the project role is
// the only thing that identifies them.
export function isFinanceUserAccess(
  access: { project?: { roles?: Array<{ id: string; name: string }> } } | null | undefined
): boolean {
  return (
    access?.project?.roles?.some(
      (r) =>
        r.id === FINANCE_USER_ROLE ||
        r.name?.toLowerCase().trim() === "finance user" ||
        r.name?.toLowerCase().trim() === "finance"
    ) === true
  );
}

