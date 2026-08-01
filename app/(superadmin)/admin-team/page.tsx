import { getAuthenticatedUser } from "@/lib/server/auth";
import { isSuperAdminUser } from "@/lib/roles";
import WorkInProgress from "../_components/WorkInProgress";
import TeamView from "./_components/TeamView";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  // Superadmin: the platform-wide team view isn't built out yet, matching the
  // documents/payments pages. Org-admins get the org-scoped team view.
  const user = await getAuthenticatedUser();
  if (isSuperAdminUser(user)) return <WorkInProgress title="Team" />;

  return <TeamView />;
}
