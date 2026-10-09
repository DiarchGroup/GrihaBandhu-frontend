import { getAuthenticatedUser } from "@/lib/server/auth";
import { loadProjectContext } from "@/lib/server/project-access";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import NoProjectAccess from "@/components/dashboard/NoProjectAccess";
import ProjectDetailLoader from "@/app/(orgadmin)/orgadmin-projects/_components/ProjectDetailLoader";

export const dynamic = "force-dynamic";

export default async function FinancePaymentDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const [user, { projectId }] = await Promise.all([getAuthenticatedUser(), params]);
  if (!user) return <ExternalRedirect loginRedirect />;

  const result = await loadProjectContext(projectId);

  if (!result.ok) {
    if (result.failure === "unauthenticated") return <ExternalRedirect loginRedirect />;
    return <NoProjectAccess projectId={projectId} reason={result.failure} />;
  }

  return (
    <ProjectAccessProvider projectId={projectId} access={result.data.access} project={result.data.project}>
      <ProjectDetailLoader projectId={projectId} backHref="/finance-payments" />
    </ProjectAccessProvider>
  );
}
