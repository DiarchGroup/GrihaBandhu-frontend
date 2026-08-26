import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { isPlatformAdminUser } from "@/lib/roles";
import DocumentsView from "./_components/DocumentsView";
import WorkInProgress from "../_components/WorkInProgress";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  // Platform admin: platform-wide documents view is still being built. Org-admins
  // see their org's documents as usual.
  const user = await getAuthenticatedUser();
  if (isPlatformAdminUser(user)) return <WorkInProgress title="Documents" />;

  const orgName = await resolveOrgName(user?.organizationId);
  return <DocumentsView myOrgId={user?.organizationId ?? null} orgName={orgName} />;
}
