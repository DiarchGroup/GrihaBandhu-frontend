import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { isPlatformAdminUser } from "@/lib/roles";
import PaymentsView from "./_components/PaymentsView";
import WorkInProgress from "../_components/WorkInProgress";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  // Platform admin: platform-wide payments view is still being built. Org-admins
  // see their org's payments as usual.
  const user = await getAuthenticatedUser();
  if (isPlatformAdminUser(user)) return <WorkInProgress title="Payments" />;

  const orgName = await resolveOrgName(user?.organizationId);
  return <PaymentsView myOrgId={user?.organizationId ?? null} orgName={orgName} />;
}
