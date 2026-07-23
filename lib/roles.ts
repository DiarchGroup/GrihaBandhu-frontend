// A role is the raw org-role string from /auth/me (e.g. "admin", "member") —
// used verbatim, no relabeling. The one synthetic value is "superadmin", which
// comes from isPlatformAdmin (the API never sends it in orgRoles).
export type Role = string;

export type RoleContext = {
  email?: string | null;
  orgRoles?: string[];
  isPlatformAdmin?: boolean;
};

export const SUPERADMIN_ROLE = "superadmin";

// Roles that get the /admin-dashboard section. This is an access rule over the
// raw org-role values — not a relabel. Superadmin sees platform-wide data; org
// "admin" sees the same section scoped to its own org. Everyone else (e.g.
// "member") stays on the portal (/dashboard).
const ADMIN_ROLES: readonly string[] = [SUPERADMIN_ROLE, "admin", "owner", "manager"];

export function isAdminUser(user: RoleContext | null | undefined): boolean {
  return ADMIN_ROLES.includes(getRoleFromUser(user));
}

// Resolve the caller's role directly from /auth/me, lowercased. Platform admin
// wins; otherwise the first org role verbatim; otherwise an email fallback.
export function getRoleFromUser(user: RoleContext | null | undefined): Role {
  if (!user) return "";

  if (user.isPlatformAdmin === true) return SUPERADMIN_ROLE;

  const orgRole = user.orgRoles?.find((r) => typeof r === "string" && r.trim() !== "");
  if (orgRole) return orgRole.trim().toLowerCase();

  return getRole(user.email);
}

export const ADMIN_EMAIL = "info@grihabandhu.com";

// Email → role fallback, only used when the caller has no org roles at all.
export function getRole(email: string | null | undefined): Role {
  const e = email?.toLowerCase().trim();
  if (!e) return "";
  if (e === ADMIN_EMAIL) return SUPERADMIN_ROLE;
  return "";
}

export function isSuperAdminUser(user: RoleContext | null | undefined): boolean {
  return getRoleFromUser(user) === SUPERADMIN_ROLE;
}

// Landing route after login. Admin-section roles (superadmin + org admins) land
// on /admin-dashboard; everyone else on the portal.
export function homeRouteForUser(user: RoleContext | null | undefined): string {
  return isAdminUser(user) ? "/admin-dashboard" : "/dashboard";
}
