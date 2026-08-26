import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { isPlatformAdminUser } from "@/lib/roles";
import ProjectsView from "./_components/ProjectsView";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  // Org-admins are scoped to their own org. Platform admin gets an org selector and
  // can view any org's projects (default: all organizations).
  const user = await getAuthenticatedUser();
  const isPlatformAdmin = isPlatformAdminUser(user);
  const orgName = isPlatformAdmin ? "" : await resolveOrgName(user?.organizationId);
  return <ProjectsView myOrgId={user?.organizationId ?? null} orgName={orgName} isPlatformAdmin={isPlatformAdmin} />;
}
