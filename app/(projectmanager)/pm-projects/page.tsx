import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import PMProjectsView from "./_components/PMProjectsView";

export const dynamic = "force-dynamic";

export default async function PMProjectsPage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);
  return <PMProjectsView orgName={orgName} />;
}
