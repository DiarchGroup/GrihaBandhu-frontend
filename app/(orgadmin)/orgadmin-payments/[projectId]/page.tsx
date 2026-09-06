import { getAuthenticatedUser } from "@/lib/server/auth";
import ProjectPaymentsLoader from "../_components/ProjectPaymentsLoader";

export const dynamic = "force-dynamic";

export default async function ProjectPaymentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const user = await getAuthenticatedUser();
  return <ProjectPaymentsLoader
    projectId={projectId}
    myOrgId={user?.organizationId ?? null}
  />;
}
