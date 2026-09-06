import { getAuthenticatedUser } from "@/lib/server/auth";
import ProjectDocumentsLoader from "../_components/ProjectDocumentsLoader";

export const dynamic = "force-dynamic";

export default async function ProjectDocumentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const user = await getAuthenticatedUser();
  return <ProjectDocumentsLoader projectId={projectId} myOrgId={user?.organizationId ?? null} />;
}
