// Raw org-role from /auth/me, verbatim. "superadmin" is the one synthetic value.
export type Role = string;

type RoleContext = {
  email?: string | null;
  orgRoles?: string[];
  isPlatformAdmin?: boolean;
};

const SUPERADMIN_ROLE = "superadmin";

// Roles that get /admin-dashboard; everyone else stays on the portal.
const ADMIN_ROLES: readonly string[] = [SUPERADMIN_ROLE, "admin", "owner", "manager"];

export function isAdminUser(user: RoleContext | null | undefined): boolean {
  return ADMIN_ROLES.includes(getRoleFromUser(user));
}

// Platform admin wins, then the first org role, then an email fallback.
export function getRoleFromUser(user: RoleContext | null | undefined): Role {
  if (!user) return "";

  if (user.isPlatformAdmin === true) return SUPERADMIN_ROLE;

  const orgRole = user.orgRoles?.find((r) => typeof r === "string" && r.trim() !== "");
  if (orgRole) return orgRole.trim().toLowerCase();

  return getRole(user.email);
}

const ADMIN_EMAIL = "info@grihabandhu.com";

// Only reached when the caller has no org roles at all.
function getRole(email: string | null | undefined): Role {
  const e = email?.toLowerCase().trim();
  if (!e) return "";
  if (e === ADMIN_EMAIL) return SUPERADMIN_ROLE;
  return "";
}

export function isSuperAdminUser(user: RoleContext | null | undefined): boolean {
  return getRoleFromUser(user) === SUPERADMIN_ROLE;
}

// Sync landing route. A PM needs resolveHomeRoute() — see lib/server/pm-access.
export function homeRouteForUser(user: RoleContext | null | undefined): string {
  return isAdminUser(user) ? "/admin-dashboard" : "/dashboard";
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
