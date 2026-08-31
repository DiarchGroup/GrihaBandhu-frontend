import { getAuthenticatedUser } from "@/lib/server/auth";
import { isPlatformAdminUser } from "@/lib/roles";
import ProjectDetailLoader from "../_components/ProjectDetailLoader";
import WorkInProgress from "../../_components/WorkInProgress";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  // The project detail view is for org-admins. The platform-wide admin
  // version isn't built out yet.
  const user = await getAuthenticatedUser();
  if (isPlatformAdminUser(user)) return <WorkInProgress title="Project Details" />;

  return <ProjectDetailLoader projectId={projectId} />;
}
