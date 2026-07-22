export type Role = "superadmin" | "project_manager" | "customer";

export type RoleContext = {
  email?: string | null;
  orgRoles?: string[];
  isPlatformAdmin?: boolean;
};

const PM_ORG_ROLES: readonly string[] = ["admin", "manager", "project_manager", "owner"];

export function getRoleFromUser(user: RoleContext | null | undefined): Role {
  if (!user) return "customer";

  if (user.isPlatformAdmin === true) return "superadmin";

  if (user.orgRoles && user.orgRoles.length > 0) {
    const roles = user.orgRoles.map((r) => r.toLowerCase());
    if (roles.some((r) => PM_ORG_ROLES.includes(r))) return "project_manager";
    return "customer";
  }

  return getRole(user.email);
}

export const ADMIN_EMAIL = "info@grihabandhu.com";

export const PM_EMAILS: readonly string[] = [
  // "pm@grihabandhu.com",
];

export function getRole(email: string | null | undefined): Role {
  const e = email?.toLowerCase().trim();
  if (!e) return "customer";
  if (e === ADMIN_EMAIL) return "superadmin";
  if (PM_EMAILS.includes(e)) return "project_manager";
  return "customer";
}

export function isSuperAdmin(email: string | null | undefined): boolean {
  return getRole(email) === "superadmin";
}

export function isProjectManager(email: string | null | undefined): boolean {
  return getRole(email) === "project_manager";
}

export function isCustomer(email: string | null | undefined): boolean {
  return getRole(email) === "customer";
}

export function isSuperAdminUser(user: RoleContext | null | undefined): boolean {
  return getRoleFromUser(user) === "superadmin";
}

export function homeRouteForRole(role: Role): string {
  return role === "superadmin" ? "/admin-dashboard" : "/dashboard";
}
