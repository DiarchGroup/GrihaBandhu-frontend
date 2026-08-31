import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { isPlatformAdminUser } from "@/lib/roles";
import OrgAdminDashboard from "./_components/OrgAdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getAuthenticatedUser();
  // Platform admin: org card shows the org count + an org selector scopes projects,
  // so no single org name is needed. Org-admins get their own org name.
  const isPlatformAdmin = isPlatformAdminUser(user);
  const orgName = isPlatformAdmin ? "" : await resolveOrgName(user?.organizationId);
  return (
    <OrgAdminDashboard
      adminName={user?.name ?? "Admin"}
      myOrgId={user?.organizationId ?? null}
      orgName={orgName}
      isPlatformAdmin={isPlatformAdmin}
    />
  );
}
