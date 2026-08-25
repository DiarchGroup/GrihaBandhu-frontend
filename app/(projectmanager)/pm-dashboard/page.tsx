import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import PMDashboard from "./_components/PMDashboard";

export const dynamic = "force-dynamic";

export default async function PMDashboardPage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);
  return <PMDashboard managerName={user?.name ?? "Project Manager"} orgName={orgName} />;
}
