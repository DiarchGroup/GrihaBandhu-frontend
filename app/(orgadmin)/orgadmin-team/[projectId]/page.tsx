import { getAuthenticatedUser } from "@/lib/server/auth";
import { isPlatformAdminUser } from "@/lib/roles";
import WorkInProgress from "../../_components/WorkInProgress";
import ProjectTeamLoader from "../_components/ProjectTeamLoader";

export const dynamic = "force-dynamic";

export default async function ProjectTeamPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  // Matches the sibling detail routes: the platform-wide view isn't built out.
  const user = await getAuthenticatedUser();
  if (isPlatformAdminUser(user)) return <WorkInProgress title="Team" />;

  return <ProjectTeamLoader projectId={projectId} />;
}
