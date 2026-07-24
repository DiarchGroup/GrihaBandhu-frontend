import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { isSuperAdminUser } from "@/lib/roles";
import SuperAdminDashboard from "./_components/SuperAdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getAuthenticatedUser();
  // Superadmin: org card shows the org count + an org selector scopes projects,
  // so no single org name is needed. Org-admins get their own org name.
  const isSuperAdmin = isSuperAdminUser(user);
  const orgName = isSuperAdmin ? "" : await resolveOrgName(user?.organizationId);
  return (
    <SuperAdminDashboard
      adminName={user?.name ?? "Admin"}
      myOrgId={user?.organizationId ?? null}
      orgName={orgName}
      isSuperAdmin={isSuperAdmin}
    />
  );
}
