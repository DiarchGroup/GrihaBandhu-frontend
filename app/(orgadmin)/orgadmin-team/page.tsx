import { getAuthenticatedUser } from "@/lib/server/auth";
import { isPlatformAdminUser } from "@/lib/roles";
import WorkInProgress from "../_components/WorkInProgress";
import TeamView from "./_components/TeamView";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  // Platform admin: the platform-wide team view isn't built out yet, matching the
  // documents/payments pages. Org-admins get the org-scoped team view.
  const user = await getAuthenticatedUser();
  if (isPlatformAdminUser(user)) return <WorkInProgress title="Team" />;

  return <TeamView />;
}
