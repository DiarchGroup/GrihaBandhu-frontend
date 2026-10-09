import { getAuthenticatedUser } from "@/lib/server/auth";
import { loadProjectContext } from "@/lib/server/project-access";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import NoProjectAccess from "@/components/dashboard/NoProjectAccess";
import ProjectDetailLoader from "../../../(orgadmin)/orgadmin-projects/_components/ProjectDetailLoader";

export const dynamic = "force-dynamic";

// Shared with the admin section; the tabs read the permissions this page
// provides, so an engineer sees Overview, BOQ and Floor Plans but no Payments
// or Camera.
//
// Access is resolved for the project in the route, not the session's default
// project: an engineer on project B opening project A must be gated on A. The
// layout's isEngineerConsultant() only proves they consult on *some* project.
export default async function EngineerProjectDetailPage({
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
      <ProjectDetailLoader projectId={projectId} backHref="/engg-projects" />
    </ProjectAccessProvider>
  );
}
